import { Router, Request, Response, NextFunction } from 'express';
import { query } from 'express-validator';
import { PrismaClient } from '@prisma/client';
import { validateRequest } from '../middleware/validation';

const router = Router();
const prisma = new PrismaClient();

// GET /api/logs
router.get(
  '/',
  [
    query('level').optional().isIn(['info', 'warning', 'error', 'success']),
    query('service').optional().isIn(['halo', 'outlook', 'planning', 'system']),
    query('limit').optional().isInt({ min: 1, max: 200 }),
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { level, service, limit } = req.query;

      const where: Record<string, unknown> = {};
      if (level) where.level = level as string;
      if (service) where.service = service as string;

      const logs = await prisma.log.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit ? parseInt(limit as string) : 50,
      });

      res.json({ success: true, data: logs });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
