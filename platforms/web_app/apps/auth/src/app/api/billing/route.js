import { NextResponse } from 'next/server';
import { getActiveStaff } from '../../../../lib/staffSession.js';
import { prisma } from 'afya-kakuma-db';

const billingRoles = ['Admin', 'Pharmacist', 'LabTechnician', 'HMISClerk', 'CampHealthCoordinator'];

function patientDetails(encounter) {
  const patient = encounter.patient;
  return {
    patientId: patient.id,
    patientName: `${patient.firstName} ${patient.lastName}`,
    uniqueHealthId: patient.uniqueHealthId,
  };
}

export async function GET() {
  const staff = await getActiveStaff();
  if (!staff) {
    return NextResponse.json({ error: 'Active staff access required' }, { status: 401 });
  }
  if (!billingRoles.includes(staff.role)) {
    return NextResponse.json({ error: 'Billing report access required' }, { status: 403 });
  }

  try {
    const [prescriptions, labOrders] = await Promise.all([
      prisma.prescription.findMany({
        include: {
          encounter: {
            select: {
              encounterDateTime: true,
              patient: { select: { id: true, firstName: true, lastName: true, uniqueHealthId: true } },
              consultationAppointment: {
                select: {
                  pharmacyPayment: { select: { paymentMethod: true, receivedAt: true } },
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.labOrder.findMany({
        where: { status: { not: 'Cancelled' } },
        include: {
          encounter: {
            select: {
              encounterDateTime: true,
              patient: { select: { id: true, firstName: true, lastName: true, uniqueHealthId: true } },
            },
          },
        },
        orderBy: { orderDateTime: 'desc' },
      }),
    ]);

    const items = [
      ...prescriptions.map((prescription) => {
        const unitPrice = prescription.unitPrice === null ? null : Number(prescription.unitPrice);
        const patient = patientDetails(prescription.encounter);
        return {
          id: prescription.id,
          category: 'Medicine',
          itemName: prescription.drugName,
          quantity: prescription.quantity,
          unitPrice,
          total: unitPrice === null ? null : Number((unitPrice * prescription.quantity).toFixed(2)),
          status: prescription.dispensed
            ? (prescription.encounter.consultationAppointment?.pharmacyPayment
              ? `Paid (${prescription.encounter.consultationAppointment.pharmacyPayment.paymentMethod}) · Dispensed`
              : 'Dispensed')
            : 'Awaiting pharmacy',
          createdAt: prescription.createdAt,
          ...patient,
        };
      }),
      ...labOrders.map((order) => {
        const unitPrice = order.unitPrice === null ? null : Number(order.unitPrice);
        const patient = patientDetails(order.encounter);
        return {
          id: order.id,
          category: 'Laboratory',
          itemName: order.testName,
          quantity: 1,
          unitPrice,
          total: unitPrice,
          status: order.status,
          createdAt: order.orderDateTime,
          ...patient,
        };
      }),
    ].sort((first, second) => new Date(second.createdAt) - new Date(first.createdAt));

    return NextResponse.json({
      items,
      totalCharges: Number(items.reduce((sum, item) => sum + (item.total || 0), 0).toFixed(2)),
      unpricedCount: items.filter((item) => item.total === null).length,
    });
  } catch (error) {
    console.error('Billing report lookup failed:', error?.code || error?.name || 'unknown');
    return NextResponse.json({ error: 'Unable to load billing report' }, { status: 500 });
  }
}
