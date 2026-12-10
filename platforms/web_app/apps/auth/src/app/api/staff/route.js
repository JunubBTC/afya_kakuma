import { NextResponse } from 'next/server';
import { hash } from 'bcryptjs';
import { auth } from '../../../../lib/auth.js';
import { prisma } from 'afya-kakuma-db';

const roleDepartments = {
  CHW: ['registration'],
  Clinician: ['consultation'],
  Pharmacist: ['pharmacy'],
  LabTechnician: ['laboratory'],
  Nutritionist: ['nutrition'],
  MHPSCounselor: ['mental-health'],
  HMISClerk: ['reporting'],
  WardNurse: ['maternity', 'pediatric', 'male-ward', 'female-ward'],
  SupplyChainOfficer: ['pharmacy'],
  CampHealthCoordinator: ['all'],
  Admin: ['admin'],
};

const publicStaffFields = {
  id: true,
  name: true,
  email: true,
  role: true,
  department: true,
  status: true,
  createdAt: true,
};

async function requireAdmin() {
  const session = await auth();
  if (session?.user?.role !== 'Admin' || !session.user.id) return null;
  const administrator = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, role: true, status: true },
  });
  if (administrator?.role !== 'Admin' || administrator.status !== 'Active') return null;
  return administrator;
}

export async function GET() {
  const administrator = await requireAdmin();
  if (!administrator) {
    return NextResponse.json({ error: 'Administrator access required' }, { status: 403 });
  }

  const staffAccounts = await prisma.user.findMany({
    select: publicStaffFields,
    orderBy: { createdAt: 'desc' },
  });
  const staff = staffAccounts.map((staff) => staff.role === 'TriageNurse'
    ? { ...staff, role: 'CHW', department: 'registration' }
    : staff);
  return NextResponse.json({ staff });
}

export async function POST(request) {
  const administrator = await requireAdmin();
  if (!administrator) {
    return NextResponse.json({ error: 'Administrator access required' }, { status: 403 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const role = body.role;
  const department = body.department;

  if (!name || !email || !email.includes('@') || password.length < 12) {
    return NextResponse.json({ error: 'Provide a name, valid email, and password of at least 12 characters' }, { status: 400 });
  }

  if (!roleDepartments[role]?.includes(department) && !roleDepartments[role]?.includes('all')) {
    return NextResponse.json({ error: 'That role cannot be assigned to the selected department' }, { status: 400 });
  }

  const passwordHash = await hash(password, 12);
  try {
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: passwordHash,
        role,
        department,
        status: 'Active',
        patientIds: [],
        encounterIds: [],
        viewedPatientIds: [],
        modifiedPatientIds: [],
        modifiedEncounterIds: [],
      },
      select: publicStaffFields,
    });
    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    if (error?.code === 'P2002') {
      return NextResponse.json({ error: 'An account with that email already exists' }, { status: 409 });
    }
    console.error('Staff account creation failed:', error);
    return NextResponse.json({ error: 'Unable to create staff account' }, { status: 500 });
  }
}
