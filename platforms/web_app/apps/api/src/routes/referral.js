import { Router, Request, Response } from 'express';
import Referral from '../models/referral.js';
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

// @route   GET /api/referrals
// @desc    Get all referrals (with optional status filter)
router.get(
  '/',
  async (req: Request, res: Response) => {
    try {
      const { status } = req.query;
      let whereClause: any = {};

      if (status) {
        whereClause.status = String(status);
      }

      const referrals = await prisma.referral.findMany({
        where: whereClause,
        orderBy: { dateCreated: 'desc' },
        take: 50,
      });

      res.json(referrals);
    } catch (error) {
      console.error('Error fetching referrals:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// @route   POST /api/referrals
// @desc    Create new referral
router.post(
  '/',
  [
    body('fromFacility').notEmpty().withMessage('From facility is required'),
    body('toFacility').notEmpty().withMessage('To facility is required'),
    body('patientId').notEmpty().withMessage('Patient ID is required'),
    body('referralType').isIn(['Internal', 'External']).withMessage('Invalid referral type'),
    body('urgency').isIn(['Routine', 'Urgent', 'Emergency']).withMessage('Invalid urgency'),
    body('reason').notEmpty().withMessage('Reason is required'),
  ],
  async (req: Request, res: Response) => {
    try {
      handleValidationErrors(req, res);

      const { fromFacility, toFacility, patientId, referralType, urgency, reason } = req.body;

      // Verify patient exists
      const patient = await prisma.patient.findUnique({
        where: { id: patientId },
      });

      if (!patient) {
        return res.status(404).json({ error: 'Patient not found' });
      }

      const newReferral = await prisma.referral.create({
        data: {
          fromFacility,
          toFacility,
          patientId,
          patientName: `${patient.firstName} ${patient.lastName}`,
          referralType,
          urgency,
          reason,
          status: 'Pending',
          dateCreated: new Date(),
        },
      });

      // Add audit log
      await prisma.auditLog.create({
        data: {
          entityType: 'Referral',
          entityId: newReferral.id,
          action: 'CREATE',
          details: `Referral from ${fromFacility} to ${toFacility} for patient ${patientId}`,
          timestamp: new Date(),
        },
      });

      res.status(201).json({
        message: 'Referral created successfully',
        referral: newReferral,
      });
    } catch (error) {
      console.error('Error creating referral:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// @route   PUT /api/referrals/:id/status
// @desc    Update referral status
router.put(
  '/:id/status',
  [param('id').isMongoId().withMessage('Invalid referral ID')],
  async (req: Request, res: Response) => {
    try {
      const { status } = req.body;

      const referral = await prisma.referral.update({
        where: { id: req.params.id },
        data: { status, dateUpdated: new Date() },
      });

      // Add audit log
      await prisma.auditLog.create({
        data: {
          entityType: 'Referral',
          entityId: referral.id,
          action: 'UPDATE',
          details: `Referral status updated to ${status}`,
          timestamp: new Date(),
        },
      });

      res.json({ message: 'Referral status updated successfully', referral });
    } catch (error) {
      console.error('Error updating referral status:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// @route   PUT /api/referrals/:id/return
// @desc    Return referral (close the loop)
router.put(
  '/:id/return',
  [param('id').isMongoId().withMessage('Invalid referral ID')],
  async (req: Request, res: Response) => {
    try {
      const referral = await prisma.referral.update({
        where: { id: req.params.id },
        data: {
          status: 'Returned',
          returnedBy: 'Kakuma Primary Clinic',
          returnReason: req.body.returnReason || 'Patient returned - referred facility could not treat',
          dateUpdated: new Date(),
        },
      });

      // Add audit log
      await prisma.auditLog.create({
        data: {
          entityType: 'Referral',
          entityId: referral.id,
          action: 'UPDATE',
          details: `Referral returned to referring facility`,
          timestamp: new Date(),
        },
      });

      res.json({ message: 'Referral returned successfully', referral });
    } catch (error) {
      console.error('Error returning referral:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

export default router;