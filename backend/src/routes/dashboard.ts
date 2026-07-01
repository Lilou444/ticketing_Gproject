import { Router, Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// GET /api/dashboard/kpis
router.get('/kpis', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const [
      ticketsOuverts,
      ticketsPlanifies,
      ticketsEnCours,
      ticketsRealises,
      ticketsAnnules,
      ticketsUrgents,
      propositionsEnAttente,
      totalTickets,
    ] = await Promise.all([
      prisma.ticket.count({ where: { statut: 'ouvert' } }),
      prisma.ticket.count({ where: { statut: 'planifie' } }),
      prisma.ticket.count({ where: { statut: 'en_cours' } }),
      prisma.ticket.count({ where: { statut: 'realise' } }),
      prisma.ticket.count({ where: { statut: 'annule' } }),
      prisma.ticket.count({ where: { priorite: 'urgent', statut: { notIn: ['realise', 'annule'] } } }),
      prisma.proposal.count({ where: { statut: 'en_attente' } }),
      prisma.ticket.count(),
    ]);

    const ticketsPlanifiesTotal = ticketsPlanifies + ticketsEnCours + ticketsRealises;
    const tauxPlanification =
      totalTickets > 0
        ? Math.round((ticketsPlanifiesTotal / totalTickets) * 100)
        : 0;

    // Charge par technicien
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay() + 1);
    startOfWeek.setHours(0, 0, 0, 0);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 4);
    endOfWeek.setHours(23, 59, 59, 999);

    const technicians = await prisma.technician.findMany({
      where: { actif: true },
      select: { id: true, nom: true, chargeMaxJours: true },
    });

    const chargesParTechnicien = await Promise.all(
      technicians.map(async (tech) => {
        const count = await prisma.ticket.count({
          where: {
            technicianId: tech.id,
            statut: { in: ['planifie', 'en_cours'] },
            plannedDate: { gte: startOfWeek, lte: endOfWeek },
          },
        });
        return {
          id: tech.id,
          nom: tech.nom,
          chargeActuelle: count,
          chargeMax: tech.chargeMaxJours,
          pourcentage: Math.round((count / tech.chargeMaxJours) * 100),
        };
      })
    );

    const chargeMoyenne =
      chargesParTechnicien.length > 0
        ? Math.round(
            chargesParTechnicien.reduce((acc, t) => acc + t.pourcentage, 0) /
              chargesParTechnicien.length
          )
        : 0;

    // Dernière sync
    const derniereSync = await prisma.log.findFirst({
      where: { service: 'halo', level: 'success' },
      orderBy: { createdAt: 'desc' },
    });

    // Tickets urgents avec SLA proche
    const ticketsUrgentsList = await prisma.ticket.findMany({
      where: {
        priorite: 'urgent',
        statut: { notIn: ['realise', 'annule'] },
      },
      include: { technician: true },
      orderBy: { slaDeadline: 'asc' },
      take: 5,
    });

    res.json({
      success: true,
      data: {
        kpis: {
          ticketsOuverts,
          ticketsPlanifies,
          ticketsEnCours,
          ticketsRealises,
          ticketsAnnules,
          ticketsUrgents,
          propositionsEnAttente,
          tauxPlanification,
          chargeMoyenneTechniciens: chargeMoyenne,
          derniereSync: derniereSync?.createdAt ?? null,
        },
        chargesParTechnicien,
        ticketsUrgentsRecents: ticketsUrgentsList.map((t) => ({
          id: t.id,
          titre: t.titre,
          client: t.client,
          slaDeadline: t.slaDeadline,
          statut: t.statut,
          technicien: t.technician?.nom ?? null,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
