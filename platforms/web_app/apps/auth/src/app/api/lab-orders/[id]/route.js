import { NextResponse } from 'next/server';
import { getActiveStaff } from '../../../../../lib/staffSession.js';
import { prisma } from 'afya-kakuma-db';

export async function PATCH(request, { params }) {
  const staff = await getActiveStaff();
  if (!staff) {
    return NextResponse.json({ error: 'Active staff access required' }, { status: 401 });
  }
  if (staff.role !== 'LabTechnician' && staff.role !== 'Admin') {
    return NextResponse.json({ error: 'Laboratory access required' }, { status: 403 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)
    || typeof body.resultValue !== 'string' || !body.resultValue.trim()
    || body.resultValue.length > 4000
    || (body.isCriticalValue !== undefined && typeof body.isCriticalValue !== 'boolean')) {
    return NextResponse.json({ error: 'Provide a result and valid critical-value flag' }, { status: 400 });
  }

  try {
    const existingOrder = await prisma.labOrder.findUnique({
      where: { id: params.id },
      select: { id: true, encounterId: true, status: true },
    });
    if (!existingOrder) {
      return NextResponse.json({ error: 'Laboratory order not found' }, { status: 404 });
    }
    if (!['Ordered', 'InProgress'].includes(existingOrder.status)) {
      return NextResponse.json({ error: 'This laboratory order is no longer pending' }, { status: 409 });
    }

    const result = await prisma.$transaction(async (transaction) => {
      const order = await transaction.labOrder.update({
        where: { id: existingOrder.id },
        data: {
          resultValue: body.resultValue.trim(),
          resultDateTime: new Date(),
          status: body.isCriticalValue ? 'Critical' : 'Completed',
          isCriticalValue: body.isCriticalValue || false,
        },
      });

      const pendingOrders = await transaction.labOrder.count({
        where: { encounterId: existingOrder.encounterId, status: { in: ['Ordered', 'InProgress'] } },
      });
      if (pendingOrders === 0) {
        const pendingPrescriptions = await transaction.prescription.count({
          where: { encounterId: existingOrder.encounterId, dispensed: false },
        });
        if (pendingPrescriptions === 0) {
          await transaction.consultationAppointment.updateMany({
            where: { encounterId: existingOrder.encounterId, status: { in: ['Scheduled', 'LabRequested'] } },
            data: { status: 'LabCompleted' },
          });
        }
      }

      await transaction.auditLog.create({
        data: {
          entityType: 'LabOrder',
          entityId: order.id,
          action: 'UPDATE',
          userId: staff.id,
          details: {
            action: 'LAB_RESULT_ENTERED',
            isCriticalValue: order.isCriticalValue,
          },
        },
      });
      return order;
    });

    return NextResponse.json({ order: result });
  } catch (error) {
    console.error('Laboratory result update failed:', error?.code || error?.name || 'unknown');
    return NextResponse.json({ error: 'Unable to save laboratory result' }, { status: 500 });
  }
}
