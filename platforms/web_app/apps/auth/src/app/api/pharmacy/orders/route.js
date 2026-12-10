import { NextResponse } from 'next/server';
import { getActiveStaff } from '../../../../../lib/staffSession.js';
import { prisma } from 'afya-kakuma-db';

export async function GET() {
  const staff = await getActiveStaff();
  if (!staff) {
    return NextResponse.json({ error: 'Active staff access required' }, { status: 401 });
  }
  if (staff.role !== 'Pharmacist' && staff.role !== 'Admin') {
    return NextResponse.json({ error: 'Pharmacy access required' }, { status: 403 });
  }

  try {
    const appointments = await prisma.consultationAppointment.findMany({
      where: { status: 'PharmacyRequested' },
      include: {
        patient: {
          select: { id: true, uniqueHealthId: true, firstName: true, lastName: true, age: true, sex: true },
        },
        clinician: { select: { id: true, name: true, department: true } },
        encounter: {
          include: {
            prescriptions: {
              where: { dispensed: false },
              orderBy: { createdAt: 'asc' },
            },
          },
        },
      },
      orderBy: { scheduledAt: 'asc' },
    });
    return NextResponse.json({ appointments });
  } catch (error) {
    console.error('Pharmacy queue lookup failed:', error?.code || error?.name || 'unknown');
    return NextResponse.json({ error: 'Unable to load pharmacy queue' }, { status: 500 });
  }
}
