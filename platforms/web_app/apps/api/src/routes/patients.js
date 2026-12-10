import { Router, Request, Response } from 'express';
import Patient from '../models/patient.js';
import Encounter from '../models/encounter.js';
import Prescription from '../models/prescription.js';
import LabOrder from '../models/laborder.js';
import NutritionRecord from '../models/nutritionrecord.js';
import PharmacyDispense from '../models/pharmacyDispense.js';
import MHPSSNote from '../models/mhpssnote.js';
import AuditLog from '../models/auditlog.js';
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

// @route   GET /api/patients
// @desc    Get all patients (with optional search)
router.get(
  '/',
  async (req: Request, res: Response) => {
    try {
      const { search, limit = '50' } = req.query;
      let patients;

      if (search) {
        // Fuzzy search by name, health ID, or next of kin
        patients = await prisma.patient.findMany({
          where: {
            OR: [
              { firstName: { contains: String(search) } },
              { lastName: { contains: String(search) } },
              { uniqueHealthId: { contains: String(search) } },
              { nextOfKin: { contains: String(search) } },
            ],
          },
          take: parseInt(limit),
          orderBy: { createdAt: 'desc' },
        });
      } else {
        patients = await prisma.patient.findMany({
          take: parseInt(limit),
          orderBy: { createdAt: 'desc' },
        });
      }

      res.json(patients);
    } catch (error) {
      console.error('Error fetching patients:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// @route   GET /api/patients/:id
// @desc    Get single patient by ID
router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid patient ID')],
  async (req: Request, res: Response) => {
    try {
      const patient = await prisma.patient.findUnique({
        where: { id: req.params.id },
        include: {
          encounters: {
            orderBy: { encounterDateTime: 'desc' },
            take: 5,
          },
          nutritionRecords: {
            take: 5,
            orderBy: { measurementDate: 'desc' },
          },
        });

      if (!patient) {
        return res.status(404).json({ error: 'Patient not found' });
      }

      res.json(patient);
    } catch (error) {
      console.error('Error fetching patient:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// @route   POST /api/patients
// @desc    Create new patient (offline-first)
router.post(
  '/',
  [
    body('firstName').notEmpty().withMessage('First name is required'),
    body('lastName').notEmpty().withMessage('Last name is required'),
    body('sex').isIn(['Male', 'Female']).withMessage('Invalid sex'),
    body('dateOfBirth').isISODate().withMessage('Valid date of birth required'),
    body('nextOfKin').notEmpty().withMessage('Next of kin is required'),
    body('householdCode').optional().isString(),
    body('identitySource').optional().isIn(['FacilityID', 'UNHCR_BHA', 'SelfReport']),
    body('identityNumber').optional().isString(),
  ],
  async (req: Request, res: Response) => {
    try {
      handleValidationErrors(req, res);

      const {
        firstName,
        lastName,
        preferredName,
        sex,
        dateOfBirth,
        age,
        phoneNumber,
        nextOfKin,
        nextOfKinPhone,
        householdCode,
        identitySource,
        identityNumber,
        photoUrl,
      } = req.body;

      // Generate unique health ID
      const year = new Date().getFullYear();
      const existing = await prisma.patient.findFirst({
        where: { uniqueHealthId: `KAK-${year}-00001` }, // Simplified - would calculate actual sequence
      });

      // In production, would calculate proper sequence from DB
      const uniqueHealthId = `KAK-${year}-${Math.floor(Math.random() * 90000) + 10000}`;

      const patient = await prisma.patient.create({
        data: {
          uniqueHealthId,
          firstName,
          lastName,
          preferredName,
          sex,
          dateOfBirth: new Date(dateOfBirth),
          age: age ? parseInt(age) : undefined,
          phoneNumber,
          nextOfKin,
          nextOfKinPhone,
          householdCode,
          identitySource,
          identityNumber,
          photoUrl,
          status: 'Active',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      });

      // Add audit log
      await prisma.auditLog.create({
        data: {
          entityType: 'Patient',
          entityId: patient.id,
          action: 'CREATE',
          details: 'New patient registration',
          timestamp: new Date(),
        },
      });

      res.status(201).json({
        message: 'Patient registered successfully',
        patient,
        uniqueHealthId,
      });
    } catch (error) {
      console.error('Error creating patient:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// @route   PUT /api/patients/:id
// @desc    Update patient
router.put(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid patient ID'),
    body('firstName').optional().notEmpty(),
    body('lastName').optional().notEmpty(),
    body('muac').optional().isNumeric(),
    body('muacColor').optional().isIn(['Red', 'Yellow', 'Green']),
  ],
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { firstName, lastName, muac, muacColor } = req.body;

      const patient = await prisma.patient.update({
        where: { id: req.params.id },
        data: {
          firstName,
          lastName,
          muac: muac ? parseFloat(muac) : undefined,
          muacColor,
          updatedAt: new Date(),
        },
      });

      // Add audit log
      await prisma.auditLog.create({
        data: {
          entityType: 'Patient',
          entityId: patient.id,
          action: 'UPDATE',
          details: `Updated patient data: ${JSON.stringify(req.body)}`,
          timestamp: new Date(),
        },
      });

      res.json({ message: 'Patient updated successfully', patient });
    } catch (error) {
      console.error('Error updating patient:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// @route   DELETE /api/patients/:id
// @desc    Soft delete patient (mark as Inactive)
router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid patient ID')],
  async (req: Request, res: Response) => {
    try {
      const patient = await prisma.patient.update({
        where: { id: req.params.id },
        data: { status: 'Inactive', updatedAt: new Date() },
      });

      await prisma.auditLog.create({
        data: {
          entityType: 'Patient',
          entityId: patient.id,
          action: 'DELETE',
          details: 'Patient marked as inactive',
          timestamp: new Date(),
        },
      });

      res.json({ message: 'Patient deactivated successfully' });
    } catch (error) {
      console.error('Error deactivating patient:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// @route   GET /api/patients/:id/encounters
// @desc    Get patient encounters
router.get(
  '/:id/encounters',
  [param('id').isMongoId().withMessage('Invalid patient ID')],
  async (req: Request, res: Response) => {
    try {
      const encounters = await prisma.encounter.findMany({
        where: { patientId: req.params.id },
        orderBy: { encounterDateTime: 'desc' },
        take: 20,
      });

      res.json(encounters);
    } catch (error) {
      console.error('Error fetching encounters:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

export default router;