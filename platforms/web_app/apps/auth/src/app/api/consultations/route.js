import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getActiveStaff } from '../../../../lib/staffSession.js';
import { prisma } from 'afya-kakuma-db';

const frontDeskRoles = ['CHW', 'TriageNurse'];
const consultationViewRoles = ['Admin', ...frontDeskRoles, 'Clinician'];

export async function GET() {
  const staff = await getActiveStaff();
  if (!staff) {
    return NextResponse.json({ error: 'Active staff access required' }, { status: 401 });
  }
  if (!consultationViewRoles.includes(staff.role)) {
    return NextResponse.json({ error: 'Consultation access required' }, { status: 403 });
  }

  const where = { status: { in: ['Scheduled', 'LabRequested', 'LabCompleted', 'PharmacyRequested', 'PharmacyCompleted'] } };
  if (staff.role === 'Clinician') where.clinicianId = staff.id;
  if (staff.role === 'CHW' || staff.role === 'TriageNurse') where.assignedById = staff.id;

  try {
    const appointments = await prisma.consultationAppointment.findMany({
      where,
      include: {
        patient: {
          select: {
            id: true,
            uniqueHealthId: true,
            firstName: true,
            lastName: true,
            sex: true,
            age: true,
            dateOfBirth: true,
          },
        },
        clinician: { select: { id: true, name: true, department: true } },
        encounter: {
          include: {
            labOrders: { orderBy: { orderDateTime: 'desc' } },
            prescriptions: { orderBy: { createdAt: 'asc' } },
          },
        },
      },
      orderBy: { scheduledAt: 'asc' },
    });
    return NextResponse.json({ appointments });
  } catch (error) {
    console.error('Consultation queue lookup failed:', error?.code || error?.name || 'unknown');
    return NextResponse.json({ error: 'Unable to load consultation queue' }, { status: 500 });
  }
}

export async function POST(request) {
  const staff = await getActiveStaff();
  if (!staff) {
    return NextResponse.json({ error: 'Active staff access required' }, { status: 401 });
  }
  if (!frontDeskRoles.includes(staff.role)) {
    return NextResponse.json({ error: 'Front desk access required' }, { status: 403 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const firstName = typeof body.firstName === 'string' ? body.firstName.trim() : '';
  const lastName = typeof body.lastName === 'string' ? body.lastName.trim() : '';
  const dateOfBirth = typeof body.dateOfBirth === 'string' ? new Date(body.dateOfBirth) : null;
  const sex = body.sex;
  const nextOfKin = typeof body.nextOfKin === 'string' ? body.nextOfKin.trim() : '';
  const householdCode = typeof body.householdCode === 'string' ? body.householdCode.trim() : '';
  const presentingConcern = typeof body.presentingConcern === 'string' ? body.presentingConcern.trim() : '';
  const priority = body.priority;
  const clinicianId = typeof body.clinicianId === 'string' ? body.clinicianId : '';
  const room = typeof body.room === 'string' ? body.room.trim() : '';
  const validDate = dateOfBirth && Number.isFinite(dateOfBirth.getTime()) && dateOfBirth <= new Date();

  if (!firstName || !lastName || !validDate || !['Female', 'Male', 'Other'].includes(sex)
    || !nextOfKin || !householdCode || !presentingConcern
    || !['Routine', 'Urgent', 'Emergency'].includes(priority)
    || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(clinicianId)) {
    return NextResponse.json({ error: 'Complete all patient, consultation, and clinician fields' }, { status: 400 });
  }

  try {
    const clinician = await prisma.user.findFirst({
      where: { id: clinicianId, role: 'Clinician', status: 'Active' },
      select: { id: true },
    });
    if (!clinician) {
      return NextResponse.json({ error: 'Select an active clinician' }, { status: 400 });
    }

    const ageAtRegistration = new Date().getFullYear() - dateOfBirth.getFullYear()
      - (new Date().toISOString().slice(5, 10) < dateOfBirth.toISOString().slice(5, 10) ? 1 : 0);
    const year = new Date().getFullYear();
    const result = await prisma.$transaction(async (transaction) => {
      const patient = await transaction.patient.create({
        data: {
          uniqueHealthId: `KAK-${year}-${randomUUID().slice(0, 8).toUpperCase()}`,
          firstName,
          lastName,
          sex,
          dateOfBirth,
          age: ageAtRegistration,
          nextOfKin,
          householdCode,
          status: 'Active',
        },
      });

      const encounter = await transaction.encounter.create({
        data: {
          patientId: patient.id,
          encounterType: 'Consultation',
          encounterDateTime: new Date(),
          location: room || 'Consultation',
          subjective: presentingConcern,
        },
      });

      const appointment = await transaction.consultationAppointment.create({
        data: {
          patientId: patient.id,
          clinicianId: clinician.id,
          assignedById: staff.id,
          encounterId: encounter.id,
          presentingConcern,
          priority,
          room: room || null,
        },
        include: {
          clinician: { select: { id: true, name: true, department: true } },
        },
      });

      await transaction.auditLog.create({
        data: {
          entityType: 'Patient',
          entityId: patient.id,
          action: 'CREATE',
          userId: staff.id,
          details: {
            action: 'REGISTER_AND_ASSIGN_CONSULTATION',
            clinicianId: clinician.id,
            appointmentId: appointment.id,
          },
        },
      });

      return { patient, appointment };
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error?.code === 'P2002') {
      return NextResponse.json({ error: 'Patient or appointment already exists' }, { status: 409 });
    }
    console.error('Patient consultation assignment failed:', error?.code || error?.name || 'unknown');
    return NextResponse.json({ error: 'Unable to register and assign patient' }, { status: 500 });
  }
}
