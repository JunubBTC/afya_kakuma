import { Router, Request, Response } from 'express';
import Encounter from '../models/encounter.js';
import Patient from '../models/patient.js';
import { body, param, validationResult } from 'express-validator';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// Helper: validate request errors
const handleValidationErrors = (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
};

// @route   GET /api/inpatient/beds
// @desc    Get bed status overview
router.get(
  '/beds',
  async (req: Request, res: Response) => {
    try {
      // In real app, would query database for bed status
      // For now, return sample data
      const beds = [
        { id: '1', bedNumber: 'Ward 3 - Bed 1', status: 'Occupied', patientId: 'KAK-2026-00123', diagnosis: 'Malaria' },
        { id: '2', bedNumber: 'Ward 3 - Bed 2', status: 'Occupied', patientId: 'KAK-2026-00456', diagnosis: 'Pneumonia' },
        { id: '3', bedNumber: 'Ward 3 - Bed 3', status: 'Occupied', patientId: 'KAK-2026-00789', diagnosis: 'Gastroenteritis' },
        { id: '4', bedNumber: 'Ward 3 - Bed 4', status: 'Available' },
        { id: '5', bedNumber: 'Ward 3 - Bed 5', status: 'Available' },
        { id: '6', bedNumber: 'Ward 3 - Bed 6', status: 'Available' },
        { id: '7', bedNumber: 'Ward 3 - Bed 7', status: 'Available' },
        { id: '8', bedNumber: 'Ward 3 - Bed 8', status: 'Available' },
      ];

      res.json(beds);
    } catch (error) {
      console.error('Error fetching bed status:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// @route   GET /api/inpatient/admissions
// @desc    Get all current admissions
router.get(
  '/admissions',
  async (req: Request, res: Response) => {
    try {
      const admissions = await prisma.encounter.findMany({
        where: { discharge: false },
        include: {
          patient: {
            select: {
              firstName: true,
              lastName: true,
              uniqueHealthId: true,
            },
          },
        },
        orderBy: { admissionDateTime: 'desc' },
        take: 50,
      });

      res.json(admissions);
    } catch (error) {
      console.error('Error fetching admissions:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// @route   POST /api/inpatient/admissions
// @desc    Create new admission
router.post(
  '/admissions',
  [
    body('patientId').notEmpty().withMessage('Patient ID is required'),
    body('bedNumber').notEmpty().withMessage('Bed number is required'),
    body('admissionType').isIn(['General', 'Isolation', 'ICU']).withMessage('Invalid admission type'),
    body('diagnosis').notEmpty().withMessage('Diagnosis is required'),
  ],
  async (req: Request, res: Response) => {
    try {
      handleValidationErrors(req, res);

      const { patientId, bedNumber, admissionType, diagnosis } = req.body;

      // Create encounter with admission data
      const admission = await prisma.encounter.create({
        data: {
          patientId,
          encounterType: 'Admission',
          encounterDateTime: new Date(),
          location: `Ward - ${bedNumber}`,
          subjective: `Admission requested by clinician`,
          assessment: `Diagnosis: ${diagnosis}`,
          plan: `Admit to ${admissionType} ward. Monitor vitals every 4 hours.`,
          discharged: false,
          admissionType,
          diagnosis,
        },
      });

      // Update patient status if needed
      await prisma.patient.update({
        where: { id: patientId },
        data: { status: 'Inactive' }, // Patient is now admitted/inpatient
      });

      // Add audit log
      await prisma.auditLog.create({
        data: {
          entityType: 'Encounter',
          entityId: admission.id,
          action: 'CREATE',
          details: `Patient ${patientId} admitted to ${bedNumber} (${admissionType})`,
          timestamp: new Date(),
        },
      });

      res.status(201).json({
        message: 'Admission created successfully',
        admission,
      });
    } catch (error) {
      console.error('Error creating admission:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// @route   PUT /api/inpatient/discharge/:id
// @desc    Discharge patient
router.put(
  '/discharge/:id',
  [param('id').isMongoId().withMessage('Invalid encounter ID')],
  async (req: Request, res: Response) => {
    try {
      const encounter = await prisma.encounter.update({
        where: { id: req.params.id },
        data: {
          discharged: true,
          dischargeDateTime: new Date(),
          plan: 'Patient discharged. Follow-up advised. Return if symptoms recur.',
        },
      });

      // Update patient status back to Active
      await prisma.patient.update({
        where: { id: encounter.patientId },
        data: { status: 'Active' },
      });

      // Add audit log
      await prisma.auditLog.create({
        data: {
          entityType: 'Encounter',
          entityId: encounter.id,
          action: 'UPDATE',
          details: `Patient ${encounter.patientId} discharged`,
          timestamp: new Date(),
        },
      });

      res.json({ message: 'Patient discharged successfully', encounter });
    } catch (error) {
      console.error('Error discharging patient:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// @route   GET /api/inpatient/patient/:id
// @desc    Get patient admission status
router.get(
  '/patient/:id',
  [param('id').isMongoId().withMessage('Invalid patient ID')],
  async (req: Request, res: Response) => {
    try {
      const patient = await prisma.patient.findUnique({
        where: { id: req.params.id },
        include: {
          encounters: {
            where: { discharged: false },
            take: 1,
            orderBy: { admissionDateTime: 'desc' },
          },
        },
      });

      if (!patient) {
        return res.status(404).json({ error: 'Patient not found' });
      }

      res.json({
        patientId: patient.id,
        uniqueHealthId: patient.uniqueHealthId,
        isAdmitted: patient.encounters.length > 0,
        currentBed: patient.encounters[0]?.location || null,
        admissionDate: patient.encounters[0]?.encounterDateTime || null,
        diagnosis: patient.encounters[0]?.assessment || null,
      });
    } catch (error) {
      console.error('Error fetching patient admission status:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

export default router;