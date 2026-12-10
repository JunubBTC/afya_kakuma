import { Router, Request, Response } from 'express';
import LabOrder from '../models/laborder.js';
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

// @route   GET /api/lab/orders
// @desc    Get all lab orders (with optional patient filter)
router.get(
  '/orders',
  async (req: Request, res: Response) => {
    try {
      const { patientId, status, priority } = req.query;
      let whereClause: any = {};

      if (patientId) {
        whereClause.patientId = String(patientId);
      }
      if (status) {
        whereClause.status = String(status);
      }
      if (priority) {
        whereClause.priority = String(priority);
      }

      const orders = await prisma.labOrder.findMany({
        where: whereClause,
        orderBy: { orderDateTime: 'desc' },
        take: 50,
      });

      res.json(orders);
    } catch (error) {
      console.error('Error fetching lab orders:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// @route   GET /api/lab/orders/:id
// @desc    Get single lab order by ID
router.get(
  '/orders/:id',
  [param('id').isMongoId().withMessage('Invalid lab order ID')],
  async (req: Request, res: Response) => {
    try {
      const order = await prisma.labOrder.findUnique({
        where: { id: req.params.id },
      });

      if (!order) {
        return res.status(404).json({ error: 'Lab order not found' });
      }

      res.json(order);
    } catch (error) {
      console.error('Error fetching lab order:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// @route   POST /api/lab/orders
// @desc    Create new lab order (offline-first)
router.post(
  '/orders',
  [
    body('testName').notEmpty().withMessage('Test name is required'),
    body('testType').isIn(['Rapid', 'Microscopy', 'PCR', 'Chemistry']).withMessage('Invalid test type'),
    body('priority').isIn(['Routine', 'Urgent', 'Critical']).withMessage('Invalid priority'),
    body('patientId').notEmpty().withMessage('Patient ID is required'),
    body('orderDateTime').optional().isISODate(),
  ],
  async (req: Request, res: Response) => {
    try {
      handleValidationErrors(req, res);

      const { testName, testType, priority, patientId, orderDateTime } = req.body;

      const order = await prisma.labOrder.create({
        data: {
          testName,
          testType,
          priority,
          patientId,
          orderDateTime: orderDateTime ? new Date(orderDateTime) : new Date(),
          status: 'Ordered',
          resultValue: 'Pending',
          isCriticalValue: priority === 'Critical' ? true : false,
          enteredBy: 'Clinician', // Would come from auth in real app
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      });

      // Add audit log
      await prisma.auditLog.create({
        data: {
          entityType: 'LabOrder',
          entityId: order.id,
          action: 'CREATE',
          details: `Lab test ordered: ${testName} for patient ${patientId}`,
          timestamp: new Date(),
        },
      });

      res.status(201).json({
        message: 'Lab order created successfully',
        order,
      });
    } catch (error) {
      console.error('Error creating lab order:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// @route   PUT /api/lab/orders/:id/result
// @desc    Enter lab result (offline-capable)
router.put(
  '/orders/:id/result',
  [
    param('id').isMongoId().withMessage('Invalid lab order ID'),
    body('resultValue').notEmpty().withMessage('Result value is required'),
    body('isCriticalValue').optional().isBoolean(),
  ],
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { resultValue, isCriticalValue } = req.body;

      const order = await prisma.labOrder.update({
        where: { id: req.params.id },
        data: {
          resultValue,
          resultDateTime: new Date(),
          status: isCriticalValue ? 'Critical' : 'Completed',
          isCriticalValue: isCriticalValue || false,
          updatedAt: new Date(),
        },
      });

      // Add audit log
      await prisma.auditLog.create({
        data: {
          entityType: 'LabOrder',
          entityId: order.id,
          action: 'UPDATE',
          details: `Lab result entered: ${resultValue}, critical: ${isCriticalValue}`,
          timestamp: new Date(),
        },
      });

      // In real app, would also:
      // - Send critical value alert to clinician
      // - Trigger SMS/pager notification
      // - Update dashboard real-time

      res.json({ message: 'Lab result entered successfully', order });
    } catch (error) {
      console.error('Error entering lab result:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// @route   DELETE /api/lab/orders/:id
// @desc    Cancel lab order
router.delete(
  '/orders/:id',
  [param('id').isMongoId().withMessage('Invalid lab order ID')],
  async (req: Request, res: Response) => {
    try {
      const order = await prisma.labOrder.update({
        where: { id: req.params.id },
        data: { status: 'Cancelled', updatedAt: new Date() },
      });

      await prisma.auditLog.create({
        data: {
          entityType: 'LabOrder',
          entityId: order.id,
          action: 'DELETE',
          details: 'Lab order cancelled',
          timestamp: new Date(),
        },
      });

      res.json({ message: 'Lab order cancelled successfully' });
    } catch (error) {
      console.error('Error cancelling lab order:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

export default router;