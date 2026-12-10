import { auth } from './auth.js';
import { prisma } from 'afya-kakuma-db';

export async function getActiveStaff() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const staff = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, role: true, status: true },
  });
  if (staff?.status !== 'Active') return null;
  return staff;
}
