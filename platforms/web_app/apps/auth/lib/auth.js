import NextAuth from 'next-auth';
import { CredentialsSignin } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { compare } from 'bcryptjs';
import { prisma } from 'afya-kakuma-db';

const maxFailedLoginAttempts = 3;

class AccountDeactivatedSignin extends CredentialsSignin {
  code = 'account-deactivated';
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const email = String(credentials?.email || '').trim().toLowerCase();
        const password = String(credentials?.password || '');
        
        console.log('[AUTH] Login attempt for:', email);
        
        if (!email || !password) {
          console.log('[AUTH] Missing email or password');
          return null;
        }

        try {
          const user = await prisma.user.findUnique({ where: { email } });
          
          console.log('[AUTH] User found:', !!user, 'Status:', user?.status);
          
          if (!user || user.status !== 'Active') {
            if (user?.deactivationReason === 'LOGIN_ATTEMPTS') {
              console.log('[AUTH] Account deactivated');
              throw new AccountDeactivatedSignin();
            }
            console.log('[AUTH] User not found or not active');
            return null;
          }

          const passwordMatch = await compare(password, user.password);
          console.log('[AUTH] Password match:', passwordMatch);
          
          if (passwordMatch) {
            if (user.failedLoginAttempts > 0) {
              await prisma.user.updateMany({
                where: { id: user.id, status: 'Active' },
                data: { failedLoginAttempts: 0 },
              });
            }
            return {
              id: user.id,
              name: user.name,
              email: user.email,
              role: user.role === 'TriageNurse' ? 'CHW' : user.role,
              department: user.role === 'TriageNurse' ? 'registration' : user.department,
            };
          }

          const attempt = await prisma.user.updateMany({
            where: {
              id: user.id,
              status: 'Active',
              failedLoginAttempts: { lt: maxFailedLoginAttempts },
            },
            data: { failedLoginAttempts: { increment: 1 } },
          });

          const updatedUser = await prisma.user.findUnique({
            where: { id: user.id },
            select: { failedLoginAttempts: true, status: true },
          });

          if (updatedUser?.status === 'Active' && updatedUser.failedLoginAttempts >= maxFailedLoginAttempts) {
            await prisma.user.updateMany({
              where: {
                id: user.id,
                status: 'Active',
                failedLoginAttempts: { gte: maxFailedLoginAttempts },
              },
              data: { status: 'Inactive', deactivationReason: 'LOGIN_ATTEMPTS' },
            });
          }

          const currentUser = await prisma.user.findUnique({
            where: { id: user.id },
            select: { status: true, deactivationReason: true },
          });
          if (currentUser?.status === 'Inactive' && currentUser.deactivationReason === 'LOGIN_ATTEMPTS') {
            throw new AccountDeactivatedSignin();
          }
          if (attempt.count === 0) return null;
        } catch (error) {
          if (error instanceof CredentialsSignin) throw error;
          console.error('Credential verification failed:', error?.code || error?.name || 'unknown');
          throw new Error('Authentication service unavailable');
        }

        return null;
      },
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: 8 * 60 * 60,
  },
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
  pages: { signIn: '/login' },
  debug: true,
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.department = user.department;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.role = token.role;
        session.user.department = token.department;
      }
      return session;
    },
  },
});
