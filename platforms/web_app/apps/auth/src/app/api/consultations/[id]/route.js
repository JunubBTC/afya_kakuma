import { NextResponse } from 'next/server';
import { getActiveStaff } from '../../../../../lib/staffSession.js';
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

export async function PATCH(request, { params }) {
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
    || !Array.isArray(body.symptoms)
    || body.symptoms.some((symptom) => !symptomOptions.includes(symptom))
    || (body.symptomNotes !== undefined && typeof body.symptomNotes !== 'string')
    || (body.symptomNotes || '').length > 2000) {
    return NextResponse.json({ error: 'Choose valid symptoms and keep notes under 2000 characters' }, { status: 400 });
  }

  try {
    const appointment = await prisma.consultationAppointment.findFirst({
      where: { id: params.id, clinicianId: staff.id },
      select: { id: true, encounterId: true },
    });
    if (!appointment) {
      return NextResponse.json({ error: 'Consultation assignment not found' }, { status: 404 });
    }
    if (!appointment.encounterId) {
      return NextResponse.json({ error: 'This consultation has no clinical encounter' }, { status: 409 });
    }

    const encounter = await prisma.$transaction(async (transaction) => {
      const updatedEncounter = await transaction.encounter.update({
        where: { id: appointment.encounterId },
        data: {
          symptoms: body.symptoms,
          symptomNotes: body.symptomNotes?.trim() || null,
        },
        select: { id: true, symptoms: true, symptomNotes: true },
      });

      await transaction.auditLog.create({
        data: {
          entityType: 'Encounter',
          entityId: updatedEncounter.id,
          action: 'UPDATE',
          userId: staff.id,
          details: { action: 'UPDATE_REPORTED_SYMPTOMS', symptoms: body.symptoms },
        },
      });
      return updatedEncounter;
    });

    return NextResponse.json({ encounter });
  } catch (error) {
    console.error('Reported symptoms update failed:', error?.code || error?.name || 'unknown');
    return NextResponse.json({ error: 'Unable to save reported symptoms' }, { status: 500 });
  }
}
