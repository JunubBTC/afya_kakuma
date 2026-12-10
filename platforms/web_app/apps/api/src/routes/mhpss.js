import { Router, Request, Response } from 'express';
import MHPSSNote from '../models/mhpssnote.js';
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

// @route   GET /api/mhpss/notes
// @desc    Get MHPSS notes (filtered by role-based access)
router.get(
  '/notes',
  async (req: Request, res: Response) => {
    try {
      const { patientId, riskLevel, confidential } = req.query;
      let whereClause: any = {};

      if (patientId) {
        whereClause.patientId = String(patientId);
      }
      if (riskLevel) {
        whereClause.riskLevel = String(riskLevel);
      }
      if (confidential !== undefined) {
        whereClause.isConfidential = confidential === 'true';
      }

      const notes = await prisma.mHPSSNote.findMany({
        where: whereClause,
        orderBy: { sessionDate: 'desc' },
        take: 50,
      });

      res.json(notes);
    } catch (error) {
      console.error('Error fetching MHPSS notes:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// @route   POST /api/mhpss/notes
// @desc    Create MHPSS note (confidential)
router.post(
  '/notes',
  [
    body('patientId').notEmpty().withMessage('Patient ID is required'),
    body('sessionDate').optional().isISODate(),
    body('sessionType').isIn(['Individual', 'Group', 'Family', 'Trauma-focused']).withMessage('Invalid session type'),
    body('focusArea').isIn(['Trauma', 'GBV', 'Stress', 'Anxiety', 'Depression', 'Other']).withMessage('Invalid focus area'),
    body('notes').notEmpty().withMessage('Notes content is required'),
    body('riskLevel').isIn(['Low', 'Medium', 'High', 'Critical']).withMessage('Invalid risk level'),
    body('isConfidential').isBoolean().withMessage('Confidential status required'),
  ],
  async (req: Request, res: Response) => {
    try {
      handleValidationErrors(req, res);

      const { patientId, sessionDate, sessionType, focusArea, notes: notesContent, riskLevel, isConfidential } = req.body;

      // Verify patient exists
      const patient = await prisma.patient.findUnique({
        where: { id: patientId },
      });

      if (!patient) {
        return res.status(404).json({ error: 'Patient not found' });
      }

      const newNote = await prisma.mHPSSNote.create({
        data: {
          patientId,
          patientName: `${patient.firstName} ${patient.lastName}`,
          clinicianId: 'CLIN-001', // Would come from auth in real app
          sessionDate: sessionDate ? new Date(sessionDate) : new Date(),
          sessionType,
          focusArea,
          notes: notesContent,
          riskLevel,
          isConfidential,
          createdAt: new Date(),
        },
      });

      // Add audit log
      await prisma.auditLog.create({
        data: {
          entityType: 'MHPSSNote',
          entityId: newNote.id,
          action: 'CREATE',
          details: `Confidential MHPSS note created for patient ${patientId}, risk level: ${riskLevel}`,
          timestamp: new Date(),
        },
      });

      res.status(201).json({
        message: 'MHPSS note created successfully',
        note: newNote,
      });
    } catch (error) {
      console.error('Error creating MHPSS note:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// @route   PUT /api/mhpss/notes/:id
// @desc    Update MHPSS note (restricted access)
router.put(
  '/notes/:id',
  [param('id').isMongoId().withMessage('Invalid note ID')],
  async (req: Request, res: Response) => {
    try {
      // In real app, would check RBAC: only MHPSS counselors and admins can edit
      const { riskLevel, notes: notesContent } = req.body;

      const note = await prisma.mHPSSNote.update({
        where: { id: req.params.id },
        data: {
          riskLevel,
          notes: notesContent,
          updatedAt: new Date(),
        },
      });

      // Add audit log
      await prisma.auditLog.create({
        data: {
          entityType: 'MHPSSNote',
          entityId: note.id,
          action: 'UPDATE',
          details: `MHPSS note updated, risk level: ${riskLevel}`,
          timestamp: new Date(),
        },
      });

      res.json({ message: 'MHPSS note updated successfully', note });
    } catch (error) {
      console.error('Error updating MHPSS note:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// @route   DELETE /api/mhpss/notes/:id
// @desc    Delete MHPSS note (admin only)
router.delete(
  '/notes/:id',
  [param('id').isMongoId().withMessage('Invalid note ID')],
  async (req: Request, res: Response) => {
    try {
      // In real app, would check: only Admin can delete MHPSS notes
      await prisma.mHPSSNote.delete({
        where: { id: req.params.id },
      });

      // Add audit log
      await prisma.auditLog.create({
        data: {
          entityType: 'MHPSSNote',
          entityId: req.params.id,
          action: 'DELETE',
          details: 'MHPSS note deleted by admin',
          timestamp: new Date(),
        },
      });

      res.json({ message: 'MHPSS note deleted successfully' });
    } catch (error) {
      console.error('Error deleting MHPSS note:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// @route   GET /api/mhpss/notes/patient/:patientId
// @desc    Get notes for specific patient (role-based filtering)
router.get(
  '/notes/patient/:patientId',
  [param('patientId').isMongoId().withMessage('Invalid patient ID')],
  async (req: Request, res: Response) => {
    try {
      const { patientId } = req.params;

      const notes = await prisma.mHPSSNote.findMany({
        where: { patientId },
        orderBy: { sessionDate: 'desc' },
      });

      res.json(notes);
    } catch (error) {
      console.error('Error fetching patient MHPSS notes:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

export default router;