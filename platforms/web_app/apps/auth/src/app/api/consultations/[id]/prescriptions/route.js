import { NextResponse } from 'next/server';
import { getActiveStaff } from '../../../../../../lib/staffSession.js';
import { prisma } from 'afya-kakuma-db';

const allowedAppointmentStatuses = ['Scheduled', 'LabRequested', 'LabCompleted', 'PharmacyCompleted'];

function validText(value, maxLength = 200) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= maxLength;
}

export async function POST(request, { params }) {
  const staff = await getActiveStaff();
  if (!staff) {
    return NextResponse.json({ error: 'Active staff access required' }, { status: 401 });
  }
  if (staff.role !== 'Clinician') {
    return NextResponse.json({ error: 'Clinician access required' }, { status: 403 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)
    || !Array.isArray(body.medicines) || body.medicines.length < 1 || body.medicines.length > 20
    || body.medicines.some((medicine) => !medicine || typeof medicine !== 'object'
      || typeof medicine.catalogItemId !== 'string'
      || !validText(medicine.dosage)
      || !validText(medicine.frequency)
      || !validText(medicine.route, 80)
      || !validText(medicine.duration, 80)
      || !Number.isInteger(medicine.quantity) || medicine.quantity < 1 || medicine.quantity > 10000
      || (medicine.instructions !== undefined && typeof medicine.instructions !== 'string')
      || (medicine.instructions || '').length > 1000)) {
    return NextResponse.json({ error: 'Provide at least one valid medicine, dosage, and quantity' }, { status: 400 });
  }

  try {
    const appointment = await prisma.consultationAppointment.findFirst({
      where: { id: params.id, clinicianId: staff.id },
      select: { id: true, encounterId: true, status: true },
    });
    if (!appointment) {
      return NextResponse.json({ error: 'Consultation assignment not found' }, { status: 404 });
    }
    if (!appointment.encounterId || !allowedAppointmentStatuses.includes(appointment.status)) {
      return NextResponse.json({ error: 'This consultation is not available for prescriptions' }, { status: 409 });
    }

    const requestedIds = [...new Set(body.medicines.map((medicine) => medicine.catalogItemId))];
    const catalogItems = await prisma.billingCatalogItem.findMany({
      where: {
        id: { in: requestedIds },
        category: 'Medicine',
        isActive: true,
        unitPrice: { not: null },
      },
    });
    const catalogById = new Map(catalogItems.map((item) => [item.id, item]));
    if (requestedIds.some((id) => !catalogById.has(id))) {
      return NextResponse.json({ error: 'One or more medicines are inactive or do not have an administrator-set price' }, { status: 409 });
    }

    const result = await prisma.$transaction(async (transaction) => {
      const claimedAppointment = await transaction.consultationAppointment.updateMany({
        where: { id: appointment.id, status: { in: allowedAppointmentStatuses } },
        data: { status: 'PharmacyRequested' },
      });
      if (claimedAppointment.count === 0) {
        throw new Error('CONSULTATION_NOT_AVAILABLE');
      }

      const prescriptions = [];
      for (const medicine of body.medicines) {
        const item = catalogById.get(medicine.catalogItemId);
        prescriptions.push(await transaction.prescription.create({
          data: {
            encounterId: appointment.encounterId,
            drugName: item.itemName,
            genericName: item.itemName,
            strength: '',
            dosage: medicine.dosage.trim(),
            frequency: medicine.frequency.trim(),
            route: medicine.route.trim(),
            duration: medicine.duration.trim(),
            quantity: medicine.quantity,
            instructions: medicine.instructions?.trim() || null,
            unitPrice: item.unitPrice,
          },
        }));
      }

      await transaction.auditLog.create({
        data: {
          entityType: 'Encounter',
          entityId: appointment.encounterId,
          action: 'CREATE',
          userId: staff.id,
          details: {
            action: 'PRESCRIPTION_SENT_TO_PHARMACY',
            prescriptionIds: prescriptions.map((prescription) => prescription.id),
          },
        },
      });
      return prescriptions;
    });

    return NextResponse.json({ prescriptions: result }, { status: 201 });
  } catch (error) {
    if (error?.message === 'CONSULTATION_NOT_AVAILABLE') {
      return NextResponse.json({ error: 'This consultation already has an active pharmacy handoff' }, { status: 409 });
    }
    console.error('Prescription handoff failed:', error?.code || error?.name || 'unknown');
    return NextResponse.json({ error: 'Unable to send prescription to pharmacy' }, { status: 500 });
  }
}
