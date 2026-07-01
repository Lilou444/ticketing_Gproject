import { Router, Request, Response, NextFunction } from 'express';
import { body, query } from 'express-validator';
import { PrismaClient } from '@prisma/client';
import { validateRequest } from '../middleware/validation';
import { parseJsonArray } from '../services/scoringService';

const router = Router();
const prisma = new PrismaClient();

// GET /api/tickets
router.get(
  '/',
  [
    query('statut').optional().isString(),
    query('priorite').optional().isString(),
    query('technicianId').optional().isString(),
    query('typeTicket').optional().isString(),
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { statut, priorite, technicianId, typeTicket } = req.query;

      const where: Record<string, unknown> = {};
      if (statut) where.statut = statut as string;
      if (priorite) where.priorite = priorite as string;
      if (technicianId) where.technicianId = technicianId as string;
      if (typeTicket) where.typeTicket = typeTicket as string;

      const tickets = await prisma.ticket.findMany({
        where,
        include: { technician: true },
        orderBy: [
          { priorite: 'asc' },
          { slaDeadline: 'asc' },
          { createdAt: 'desc' },
        ],
      });

      const formattedTickets = tickets.map((t) => ({
        ...t,
        competencesRequises: parseJsonArray(t.competencesRequises),
        technician: t.technician
          ? {
              ...t.technician,
              competences: parseJsonArray(t.technician.competences),
            }
          : null,
      }));

      res.json({ success: true, data: formattedTickets });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/tickets/:id
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ticket = await prisma.ticket.findUnique({
      where: { id: req.params.id },
      include: {
        technician: true,
        proposals: {
          include: { technician: true },
          orderBy: { score: 'desc' },
        },
      },
    });

    if (!ticket) {
      res.status(404).json({ success: false, error: { message: 'Ticket non trouvé' } });
      return;
    }

    res.json({
      success: true,
      data: {
        ...ticket,
        competencesRequises: parseJsonArray(ticket.competencesRequises),
        technician: ticket.technician
          ? {
              ...ticket.technician,
              competences: parseJsonArray(ticket.technician.competences),
            }
          : null,
        proposals: ticket.proposals.map((p) => ({
          ...p,
          scoreDetail: JSON.parse(p.scoreDetail),
          technician: {
            ...p.technician,
            competences: parseJsonArray(p.technician.competences),
          },
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/tickets/:id/status
router.patch(
  '/:id/status',
  [
    body('statut')
      .isIn(['ouvert', 'planifie', 'en_cours', 'realise', 'annule'])
      .withMessage('Statut invalide'),
    body('note').optional().isString(),
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { statut, note } = req.body as { statut: string; note?: string };

      const ticket = await prisma.ticket.findUnique({
        where: { id: req.params.id },
      });

      if (!ticket) {
        res.status(404).json({ success: false, error: { message: 'Ticket non trouvé' } });
        return;
      }

      const updated = await prisma.ticket.update({
        where: { id: req.params.id },
        data: { statut },
        include: { technician: true },
      });

      await prisma.log.create({
        data: {
          level: 'info',
          service: 'system',
          message: `Statut ticket "${ticket.titre}" mis à jour: ${ticket.statut} → ${statut}`,
          details: JSON.stringify({ ticketId: ticket.id, ancienStatut: ticket.statut, nouveauStatut: statut, note }),
        },
      });

      res.json({
        success: true,
        data: {
          ...updated,
          competencesRequises: parseJsonArray(updated.competencesRequises),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
