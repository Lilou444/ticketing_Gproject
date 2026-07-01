import { Router, Request, Response, NextFunction } from 'express';
import { body, query } from 'express-validator';
import { PrismaClient } from '@prisma/client';
import { validateRequest } from '../middleware/validation';
import { parseJsonArray } from '../services/scoringService';
import { generateProposals, acceptProposal } from '../services/planningEngine';
import * as outlookMockService from '../mocks/outlookMockService';

const router = Router();
const prisma = new PrismaClient();

// GET /api/proposals
router.get(
  '/',
  [
    query('statut').optional().isString(),
    query('ticketId').optional().isString(),
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { statut, ticketId } = req.query;

      const where: Record<string, unknown> = {};
      if (statut) where.statut = statut as string;
      if (ticketId) where.ticketId = ticketId as string;

      const proposals = await prisma.proposal.findMany({
        where,
        include: {
          ticket: true,
          technician: true,
        },
        orderBy: [{ score: 'desc' }, { createdAt: 'desc' }],
      });

      const formatted = proposals.map((p) => ({
        ...p,
        scoreDetail: JSON.parse(p.scoreDetail) as Record<string, unknown>,
        ticket: {
          ...p.ticket,
          competencesRequises: parseJsonArray(p.ticket.competencesRequises),
        },
        technician: {
          ...p.technician,
          competences: parseJsonArray(p.technician.competences),
        },
      }));

      res.json({ success: true, data: formatted });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/proposals/generate
router.post('/generate', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { ticketId } = req.body as { ticketId?: string };

    const count = await generateProposals(ticketId);

    res.json({
      success: true,
      data: { propositionsGenerees: count },
      message: `${count} proposition(s) générée(s)`,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/proposals/:id/accept
router.post('/:id/accept', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await acceptProposal(req.params.id);

    if (!result.success) {
      res.status(400).json({ success: false, error: { message: result.message } });
      return;
    }

    // Créer l'événement Outlook
    const proposal = await prisma.proposal.findUnique({
      where: { id: req.params.id },
      include: { ticket: true, technician: true },
    });

    if (proposal) {
      const proposedEnd = new Date(
        proposal.proposedDate.getTime() + proposal.proposedDurationMin * 60 * 1000
      );

      const eventId = await outlookMockService.createEvent({
        subject: `[PlanniPSA] ${proposal.ticket.titre}`,
        start: proposal.proposedDate,
        end: proposedEnd,
        attendees: [proposal.technician.email],
        body: `Ticket: ${proposal.ticket.haloId}\nClient: ${proposal.ticket.client}\n${proposal.ticket.description}`,
        location: proposal.ticket.client,
      });

      // Mettre à jour le ticket avec l'ID de l'événement Outlook
      await prisma.ticket.update({
        where: { id: proposal.ticketId },
        data: { outlookEventId: eventId },
      });
    }

    res.json({ success: true, message: result.message });
  } catch (err) {
    next(err);
  }
});

// POST /api/proposals/:id/refuse
router.post('/:id/refuse', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const proposal = await prisma.proposal.findUnique({
      where: { id: req.params.id },
    });

    if (!proposal) {
      res.status(404).json({ success: false, error: { message: 'Proposition non trouvée' } });
      return;
    }

    if (proposal.statut !== 'en_attente') {
      res.status(400).json({ success: false, error: { message: 'Cette proposition ne peut plus être refusée' } });
      return;
    }

    await prisma.proposal.update({
      where: { id: req.params.id },
      data: { statut: 'refusee', validatedAt: new Date() },
    });

    const { raison } = req.body as { raison?: string };

    await prisma.log.create({
      data: {
        level: 'info',
        service: 'planning',
        message: `Proposition refusée: ${proposal.id}`,
        details: JSON.stringify({ proposalId: proposal.id, raison }),
      },
    });

    res.json({ success: true, message: 'Proposition refusée' });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/proposals/:id/modify
router.patch(
  '/:id/modify',
  [
    body('proposedDate').isISO8601().withMessage('Date invalide'),
    body('proposedDurationMin').isInt({ min: 30, max: 480 }).withMessage('Durée invalide (30-480 min)'),
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { proposedDate, proposedDurationMin } = req.body as {
        proposedDate: string;
        proposedDurationMin: number;
      };

      const proposal = await prisma.proposal.findUnique({
        where: { id: req.params.id },
        include: { ticket: true, technician: true },
      });

      if (!proposal) {
        res.status(404).json({ success: false, error: { message: 'Proposition non trouvée' } });
        return;
      }

      const newDate = new Date(proposedDate);

      const updated = await prisma.proposal.update({
        where: { id: req.params.id },
        data: {
          proposedDate: newDate,
          proposedDurationMin,
          statut: 'modifiee',
          validatedAt: new Date(),
        },
        include: { ticket: true, technician: true },
      });

      // Mettre à jour le ticket
      await prisma.ticket.update({
        where: { id: proposal.ticketId },
        data: {
          plannedDate: newDate,
          plannedDurationMin: proposedDurationMin,
          statut: 'planifie',
          technicianId: proposal.technicianId,
        },
      });

      // Mettre à jour l'événement Outlook si existant
      if (proposal.ticket.outlookEventId) {
        const newEnd = new Date(newDate.getTime() + proposedDurationMin * 60 * 1000);
        await outlookMockService.updateEvent(proposal.ticket.outlookEventId, {
          start: newDate,
          end: newEnd,
        });
      }

      await prisma.log.create({
        data: {
          level: 'info',
          service: 'planning',
          message: `Proposition modifiée: "${proposal.ticket.titre}"`,
          details: JSON.stringify({
            proposalId: proposal.id,
            nouvelleDatee: newDate,
            nouvelleDuree: proposedDurationMin,
          }),
        },
      });

      res.json({
        success: true,
        data: {
          ...updated,
          scoreDetail: JSON.parse(updated.scoreDetail) as Record<string, unknown>,
          ticket: {
            ...updated.ticket,
            competencesRequises: parseJsonArray(updated.ticket.competencesRequises),
          },
          technician: {
            ...updated.technician,
            competences: parseJsonArray(updated.technician.competences),
          },
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
