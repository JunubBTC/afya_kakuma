import { NextResponse } from 'next/server';
import { getActiveStaff } from '../../../../lib/staffSession.js';
import { prisma } from 'afya-kakuma-db';

export async function GET() {
  const staff = await getActiveStaff();
  if (!staff) {
    return NextResponse.json({ error: 'Active staff access required' }, { status: 401 });
  }
  if (staff.role !== 'LabTechnician' && staff.role !== 'Admin') {
    return NextResponse.json({ error: 'Laboratory access required' }, { status: 403 });
  }

  try {
    const orders = await prisma.labOrder.findMany({
      where: { status: { in: ['Ordered', 'InProgress'] } },
      include: {
        encounter: {
          include: {
            patient: {
              select: {
                id: true,
                uniqueHealthId: true,
                firstName: true,
                lastName: true,
                sex: true,
                age: true,
              },
            },
            consultationAppointment: {
              include: { clinician: { select: { name: true, department: true } } },
            },
          },
        },
      },
      orderBy: { orderDateTime: 'asc' },
    });
    return NextResponse.json({ orders });
  } catch (error) {
    console.error('Laboratory queue lookup failed:', error?.code || error?.name || 'unknown');
    return NextResponse.json({ error: 'Unable to load laboratory queue' }, { status: 500 });
  }
}
