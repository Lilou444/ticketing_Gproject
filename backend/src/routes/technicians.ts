import { Router, Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { parseJsonArray } from '../services/scoringService';

const router = Router();
const prisma = new PrismaClient();

// GET /api/technicians
router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const technicians = await prisma.technician.findMany({
      include: {
        tickets: {
          where: { statut: { in: ['planifie', 'en_cours'] } },
        },
      },
      orderBy: { nom: 'asc' },
    });

    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay() + 1);
    startOfWeek.setHours(0, 0, 0, 0);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 4);
    endOfWeek.setHours(23, 59, 59, 999);

    const formattedTechnicians = await Promise.all(
      technicians.map(async (tech) => {
        const ticketsSemaine = await prisma.ticket.count({
          where: {
            technicianId: tech.id,
            statut: { in: ['planifie', 'en_cours'] },
            plannedDate: { gte: startOfWeek, lte: endOfWeek },
          },
        });

        return {
          id: tech.id,
          haloAgentId: tech.haloAgentId,
          nom: tech.nom,
          email: tech.email,
          competences: parseJsonArray(tech.competences),
          chargeMaxJours: tech.chargeMaxJours,
          actif: tech.actif,
          chargeActuelle: ticketsSemaine,
          ticketsPlanifies: tech.tickets.length,
          pourcentageCharge: Math.round((ticketsSemaine / tech.chargeMaxJours) * 100),
        };
      })
    );

    res.json({ success: true, data: formattedTechnicians });
  } catch (err) {
    next(err);
  }
});

// GET /api/technicians/:id
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const technician = await prisma.technician.findUnique({
      where: { id: req.params.id },
      include: {
        tickets: {
          where: { statut: { in: ['planifie', 'en_cours', 'ouvert'] } },
          orderBy: { plannedDate: 'asc' },
        },
      },
    });

    if (!technician) {
      res.status(404).json({ success: false, error: { message: 'Technicien non trouvé' } });
      return;
    }

    res.json({
      success: true,
      data: {
        ...technician,
        competences: parseJsonArray(technician.competences),
        tickets: technician.tickets.map((t) => ({
          ...t,
          competencesRequises: parseJsonArray(t.competencesRequises),
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
