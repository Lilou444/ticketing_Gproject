import { PrismaClient } from '@prisma/client';
import { scoreTicketTechnician, checkOverlap } from './scoringService';

const prisma = new PrismaClient();

function getNextWorkingDays(count: number): Date[] {
  const dates: Date[] = [];
  const now = new Date();
  let current = new Date(now);

  while (dates.length < count) {
    current = new Date(current.getTime() + 24 * 60 * 60 * 1000);
    const day = current.getDay();
    if (day !== 0 && day !== 6) {
      // Pas samedi ni dimanche
      dates.push(new Date(current));
    }
  }

  return dates;
}

function generateTimeSlots(date: Date): Date[] {
  const slots: Date[] = [];
  const baseDate = new Date(date);
  baseDate.setHours(0, 0, 0, 0);

  // Créneaux de 9h à 15h (pour laisser 2h de marge avant 17h)
  const startHours = [9, 10, 11, 14];

  for (const hour of startHours) {
    const slot = new Date(baseDate);
    slot.setHours(hour, 0, 0, 0);
    slots.push(slot);
  }

  return slots;
}

function estimateDuration(typeTicket: string, priorite: string): number {
  const baseDurations: Record<string, number> = {
    Incident: 120,
    Projet: 480,
    Audit: 240,
    Conformité: 240,
    Configuration: 180,
    Maintenance: 120,
    Formation: 240,
    Sécurité: 180,
  };

  const base = baseDurations[typeTicket] ?? 120;

  // Ajustement selon priorité
  if (priorite === 'urgent') return Math.min(base, 180);
  return base;
}

export async function generateProposals(ticketId?: string): Promise<number> {
  const whereClause = ticketId
    ? { id: ticketId, statut: 'ouvert' }
    : { statut: 'ouvert' };

  const tickets = await prisma.ticket.findMany({
    where: whereClause,
  });

  const technicians = await prisma.technician.findMany({
    where: { actif: true },
  });

  let totalProposals = 0;

  for (const ticket of tickets) {
    // Supprimer les propositions existantes en attente pour ce ticket
    await prisma.proposal.deleteMany({
      where: { ticketId: ticket.id, statut: 'en_attente' },
    });

    const candidateProposals: Array<{
      technicianId: string;
      proposedDate: Date;
      proposedDurationMin: number;
      score: number;
      scoreDetailStr: string;
    }> = [];

    const workingDays = getNextWorkingDays(5);
    const duration = estimateDuration(ticket.typeTicket, ticket.priorite);

    for (const technician of technicians) {
      const scoringResult = await scoreTicketTechnician(ticket, technician);

      if (!scoringResult || scoringResult.score === 0) continue;

      // Essayer différents créneaux
      for (const day of workingDays) {
        const slots = generateTimeSlots(day);

        for (const slot of slots) {
          const hasOverlap = await checkOverlap(technician.id, slot, duration);

          if (!hasOverlap) {
            candidateProposals.push({
              technicianId: technician.id,
              proposedDate: slot,
              proposedDurationMin: duration,
              score: scoringResult.score,
              scoreDetailStr: JSON.stringify(scoringResult.scoreDetail),
            });
            break; // Prendre le premier créneau disponible par technicien
          }
        }

        if (
          candidateProposals.some((p) => p.technicianId === technician.id)
        ) {
          break; // Arrêter dès qu'on a un créneau pour ce technicien
        }
      }
    }

    // Trier par score décroissant et prendre les 3 meilleures
    const top3 = candidateProposals
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    for (const proposal of top3) {
      await prisma.proposal.create({
        data: {
          ticketId: ticket.id,
          technicianId: proposal.technicianId,
          proposedDate: proposal.proposedDate,
          proposedDurationMin: proposal.proposedDurationMin,
          score: proposal.score,
          scoreDetail: proposal.scoreDetailStr,
          statut: 'en_attente',
        },
      });
      totalProposals++;
    }

    if (top3.length > 0) {
      await prisma.log.create({
        data: {
          level: 'success',
          service: 'planning',
          message: `${top3.length} proposition(s) générée(s) pour "${ticket.titre}"`,
          details: JSON.stringify({
            ticketId: ticket.id,
            propositions: top3.length,
            meilleurScore: top3[0]?.score,
          }),
        },
      });
    } else {
      await prisma.log.create({
        data: {
          level: 'warning',
          service: 'planning',
          message: `Aucune proposition possible pour "${ticket.titre}"`,
          details: JSON.stringify({
            ticketId: ticket.id,
            raison: 'Aucun technicien disponible avec les compétences requises',
          }),
        },
      });
    }
  }

  return totalProposals;
}

export async function acceptProposal(
  proposalId: string
): Promise<{ success: boolean; message: string }> {
  const proposal = await prisma.proposal.findUnique({
    where: { id: proposalId },
    include: { ticket: true, technician: true },
  });

  if (!proposal) {
    return { success: false, message: 'Proposition non trouvée' };
  }

  if (proposal.statut !== 'en_attente') {
    return { success: false, message: 'Cette proposition ne peut plus être acceptée' };
  }

  // Vérifier les chevauchements avant d'accepter
  const hasOverlap = await checkOverlap(
    proposal.technicianId,
    proposal.proposedDate,
    proposal.proposedDurationMin,
    proposal.ticketId
  );

  if (hasOverlap) {
    return {
      success: false,
      message: 'Créneau en conflit avec une autre intervention',
    };
  }

  // Accepter la proposition et mettre à jour le ticket
  await prisma.$transaction([
    prisma.proposal.update({
      where: { id: proposalId },
      data: { statut: 'acceptee', validatedAt: new Date() },
    }),
    // Refuser les autres propositions pour ce ticket
    prisma.proposal.updateMany({
      where: { ticketId: proposal.ticketId, id: { not: proposalId }, statut: 'en_attente' },
      data: { statut: 'refusee' },
    }),
    // Mettre à jour le ticket
    prisma.ticket.update({
      where: { id: proposal.ticketId },
      data: {
        statut: 'planifie',
        plannedDate: proposal.proposedDate,
        plannedDurationMin: proposal.proposedDurationMin,
        technicianId: proposal.technicianId,
      },
    }),
  ]);

  await prisma.log.create({
    data: {
      level: 'success',
      service: 'planning',
      message: `Proposition acceptée: "${proposal.ticket.titre}" → ${proposal.technician.nom}`,
      details: JSON.stringify({
        proposalId,
        ticketId: proposal.ticketId,
        technicianId: proposal.technicianId,
        date: proposal.proposedDate,
      }),
    },
  });

  return { success: true, message: 'Proposition acceptée avec succès' };
}
