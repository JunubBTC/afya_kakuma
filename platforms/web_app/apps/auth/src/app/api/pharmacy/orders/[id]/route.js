import { NextResponse } from 'next/server';
import { getActiveStaff } from '../../../../../../lib/staffSession.js';
import { prisma } from 'afya-kakuma-db';

export async function PATCH(request, { params }) {
  const staff = await getActiveStaff();
  if (!staff) {
    return NextResponse.json({ error: 'Active staff access required' }, { status: 401 });
  }
  if (staff.role !== 'Pharmacist' && staff.role !== 'Admin') {
    return NextResponse.json({ error: 'Pharmacy access required' }, { status: 403 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body) || body.action !== 'dispense') {
    return NextResponse.json({ error: 'Choose a valid pharmacy action' }, { status: 400 });
  }

  try {
    const appointment = await prisma.consultationAppointment.findUnique({
      where: { id: params.id },
      select: { id: true, encounterId: true, status: true },
    });
    if (!appointment || !appointment.encounterId) {
      return NextResponse.json({ error: 'Pharmacy assignment not found' }, { status: 404 });
    }
    if (appointment.status !== 'PharmacyRequested') {
      return NextResponse.json({ error: 'This pharmacy assignment is no longer pending' }, { status: 409 });
    }

    const result = await prisma.$transaction(async (transaction) => {
      const update = await transaction.prescription.updateMany({
        where: { encounterId: appointment.encounterId, dispensed: false },
        data: {
          dispensed: true,
          dispensedAt: new Date(),
          dispensedBy: staff.id,
        },
      });
      if (update.count === 0) {
        throw new Error('NO_PENDING_PRESCRIPTIONS');
      }

      await transaction.consultationAppointment.update({
        where: { id: appointment.id },
        data: { status: 'PharmacyCompleted' },
      });
      await transaction.auditLog.create({
        data: {
          entityType: 'Encounter',
          entityId: appointment.encounterId,
          action: 'UPDATE',
          userId: staff.id,
          details: { action: 'PHARMACY_PRESCRIPTIONS_DISPENSED', count: update.count },
        },
      });
      return update.count;
    });

    return NextResponse.json({ dispensedCount: result });
  } catch (error) {
    if (error?.message === 'NO_PENDING_PRESCRIPTIONS') {
      return NextResponse.json({ error: 'There are no pending medicines to dispense' }, { status: 409 });
    }
    console.error('Pharmacy dispense update failed:', error?.code || error?.name || 'unknown');
    return NextResponse.json({ error: 'Unable to complete pharmacy handoff' }, { status: 500 });
  }
}
