import { NextResponse } from 'next/server';
import { getActiveStaff } from '../../../../lib/staffSession.js';
import { prisma } from 'afya-kakuma-db';

export async function GET() {
  const staff = await getActiveStaff();
  if (!staff) {
    return NextResponse.json({ error: 'Active staff access required' }, { status: 401 });
  }
  if (!['Admin', 'CHW', 'TriageNurse'].includes(staff.role)) {
    return NextResponse.json({ error: 'Front desk access required' }, { status: 403 });
  }

  try {
    const clinicians = await prisma.user.findMany({
      where: { role: 'Clinician', status: 'Active' },
      select: { id: true, name: true, department: true },
      orderBy: { name: 'asc' },
    });
    return NextResponse.json({ clinicians });
  } catch (error) {
    console.error('Clinician list lookup failed:', error?.code || error?.name || 'unknown');
    return NextResponse.json({ error: 'Unable to load clinicians' }, { status: 500 });
  }
}
