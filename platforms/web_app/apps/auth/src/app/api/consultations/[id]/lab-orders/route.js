import { NextResponse } from 'next/server';
import { getActiveStaff } from '../../../../../../lib/staffSession.js';
import { prisma } from 'afya-kakuma-db';

const symptomOptions = [
  'Fever or chills',
  'Headache',
  'Cough',
  'Difficulty breathing',
  'Chest pain',
  'Abdominal pain',
  'Vomiting',
  'Diarrhea',
  'Fatigue or weakness',
  'Painful urination',
  'Skin rash',
  'Muscle or joint pain',
];

const labTestTypes = {
  'HIV Rapid Test': 'Rapid',
  'Malaria RDT': 'Rapid',
  'Malaria Rapid Diagnostic Test': 'Rapid',
  'Random Blood Glucose': 'Chemistry',
  'Urine Pregnancy Test': 'Rapid',
  'Blood Smear microscopy': 'Microscopy',
  'CBC (Complete Blood Count)': 'Haematology',
  'Complete Blood Count': 'Haematology',
  Urinalysis: 'Urinalysis',
  'Stool Microscopy': 'Microscopy',
  'Blood Group and Rh': 'Haematology',
  'Hepatitis B Surface Antigen': 'Rapid',
  'Widal Test': 'Serology',
  'Liver Function Tests': 'Chemistry',
  'Renal Function Tests': 'Chemistry',
  'Sputum GeneXpert (TB)': 'Molecular',
};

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
    || typeof body.testName !== 'string' || !body.testName.trim()
    || !['Routine', 'Urgent', 'Critical'].includes(body.priority)
    || !Array.isArray(body.symptoms)
    || body.symptoms.some((symptom) => !symptomOptions.includes(symptom))
    || (body.symptomNotes !== undefined && typeof body.symptomNotes !== 'string')
    || (body.symptomNotes || '').length > 2000) {
    return NextResponse.json({ error: 'Select a valid test and priority, and provide valid symptom details' }, { status: 400 });
  }

  try {
    const appointment = await prisma.consultationAppointment.findFirst({
      where: { id: params.id, clinicianId: staff.id },
      select: { id: true, encounterId: true, status: true },
    });
    if (!appointment) {
      return NextResponse.json({ error: 'Consultation assignment not found' }, { status: 404 });
    }
    if (!appointment.encounterId || !['Scheduled', 'LabRequested', 'LabCompleted', 'PharmacyCompleted'].includes(appointment.status)) {
      return NextResponse.json({ error: 'This consultation is not available for laboratory orders' }, { status: 409 });
    }

    const catalogItem = await prisma.billingCatalogItem.findFirst({
      where: {
        category: 'Laboratory',
        itemName: body.testName.trim(),
        isActive: true,
        unitPrice: { not: null },
      },
    });
    if (!catalogItem) {
      return NextResponse.json({ error: 'This test has no active administrator-set price' }, { status: 409 });
    }

    const result = await prisma.$transaction(async (transaction) => {
      await transaction.encounter.update({
        where: { id: appointment.encounterId },
        data: {
          symptoms: body.symptoms,
          symptomNotes: body.symptomNotes?.trim() || null,
        },
      });

      const order = await transaction.labOrder.create({
        data: {
          encounterId: appointment.encounterId,
          testName: catalogItem.itemName,
          testType: labTestTypes[catalogItem.itemName] || 'Other',
          unitPrice: catalogItem.unitPrice,
          orderDateTime: new Date(),
          priority: body.priority,
          resultValue: 'Pending',
          enteredBy: staff.id,
          status: 'Ordered',
        },
        include: {
          encounter: {
            include: { patient: { select: { id: true, firstName: true, lastName: true } } },
          },
        },
      });

      await transaction.consultationAppointment.update({
        where: { id: appointment.id },
        data: { status: 'LabRequested' },
      });
      await transaction.auditLog.create({
        data: {
          entityType: 'LabOrder',
          entityId: order.id,
          action: 'CREATE',
          userId: staff.id,
          details: {
            action: 'LAB_TEST_ORDERED',
            testName: order.testName,
            priority: order.priority,
            symptoms: body.symptoms,
          },
        },
      });
      return order;
    });

    return NextResponse.json({ order: result }, { status: 201 });
  } catch (error) {
    console.error('Laboratory order creation failed:', error?.code || error?.name || 'unknown');
    return NextResponse.json({ error: 'Unable to send test to laboratory' }, { status: 500 });
  }
}
