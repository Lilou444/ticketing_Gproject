import { Router, Request, Response, NextFunction } from 'express';
import { syncTickets } from '../mocks/haloMockService';

const router = Router();

// POST /api/sync/halo
router.post('/halo', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await syncTickets();

    res.json({
      success: true,
      data: result,
      message: `Synchronisation terminée: ${result.imported} importés, ${result.updated} mis à jour`,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
