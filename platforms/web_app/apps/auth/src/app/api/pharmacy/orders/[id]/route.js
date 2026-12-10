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
  if (!body || typeof body !== 'object' || Array.isArray(body)
    || body.action !== 'pay-and-dispense'
    || !['Cash', 'M-Pesa'].includes(body.paymentMethod)) {
    return NextResponse.json({ error: 'Confirm payment with a valid payment method before dispensing' }, { status: 400 });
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
      const prescriptions = await transaction.prescription.findMany({
        where: { encounterId: appointment.encounterId, dispensed: false },
        select: { quantity: true, unitPrice: true },
      });
      if (prescriptions.length === 0) {
        throw new Error('NO_PENDING_PRESCRIPTIONS');
      }
      if (prescriptions.some((prescription) => prescription.unitPrice === null)) {
        throw new Error('UNPRICED_PRESCRIPTIONS');
      }

      const totalCents = prescriptions.reduce(
        (sum, prescription) => sum + Math.round(Number(prescription.unitPrice) * 100) * prescription.quantity,
        0,
      );
      if (!Number.isSafeInteger(totalCents) || totalCents <= 0) {
        throw new Error('INVALID_PHARMACY_TOTAL');
      }
      const amount = (totalCents / 100).toFixed(2);

      await transaction.pharmacyPayment.create({
        data: {
          appointmentId: appointment.id,
          amount,
          paymentMethod: body.paymentMethod,
          receivedBy: staff.id,
        },
      });

      const update = await transaction.prescription.updateMany({
        where: { encounterId: appointment.encounterId, dispensed: false },
        data: {
          dispensed: true,
          dispensedAt: new Date(),
          dispensedBy: staff.id,
        },
      });
      if (update.count !== prescriptions.length) {
        throw new Error('PHARMACY_ASSIGNMENT_ALREADY_PROCESSED');
      }

      const appointmentUpdate = await transaction.consultationAppointment.updateMany({
        where: { id: appointment.id, status: 'PharmacyRequested' },
        data: { status: 'PharmacyCompleted' },
      });
      if (appointmentUpdate.count !== 1) {
        throw new Error('PHARMACY_ASSIGNMENT_ALREADY_PROCESSED');
      }

      await transaction.auditLog.create({
        data: {
          entityType: 'Encounter',
          entityId: appointment.encounterId,
          action: 'UPDATE',
          userId: staff.id,
          details: {
            action: 'PHARMACY_PAYMENT_AND_DISPENSE',
            count: update.count,
            amount,
            paymentMethod: body.paymentMethod,
          },
        },
      });
      return { dispensedCount: update.count, amount };
    });

    return NextResponse.json({
      ...result,
      paymentMethod: body.paymentMethod,
    });
  } catch (error) {
    if (error?.message === 'NO_PENDING_PRESCRIPTIONS') {
      return NextResponse.json({ error: 'There are no pending medicines to dispense' }, { status: 409 });
    }
    if (error?.message === 'UNPRICED_PRESCRIPTIONS') {
      return NextResponse.json({ error: 'Every medicine must have a price before payment and dispensing' }, { status: 409 });
    }
    if (error?.message === 'INVALID_PHARMACY_TOTAL') {
      return NextResponse.json({ error: 'The pharmacy total is invalid; please contact an administrator' }, { status: 409 });
    }
    if (error?.message === 'PHARMACY_ASSIGNMENT_ALREADY_PROCESSED' || error?.code === 'P2002') {
      return NextResponse.json({ error: 'This pharmacy assignment has already been paid or completed' }, { status: 409 });
    }
    console.error('Pharmacy dispense update failed:', error?.code || error?.name || 'unknown');
    return NextResponse.json({ error: 'Unable to record pharmacy payment and complete handoff' }, { status: 500 });
  }
}
