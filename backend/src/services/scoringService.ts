import { PrismaClient, Ticket, Technician } from '@prisma/client';
import { ScoreDetail } from '../types';

const prisma = new PrismaClient();

function parseJsonArray(jsonStr: string): string[] {
  try {
    return JSON.parse(jsonStr) as string[];
  } catch {
    return [];
  }
}

function getSlaScore(slaDeadline: Date | null): number {
  if (!slaDeadline) return 5;

  const now = new Date();
  const diffMs = slaDeadline.getTime() - now.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);

  if (diffHours < 4) return 25;
  if (diffHours < 24) return 20;
  if (diffHours < 48) return 15;
  if (diffHours < 72) return 10;
  return 5;
}

function getPrioriteScore(priorite: string): number {
  switch (priorite) {
    case 'urgent':
      return 30;
    case 'normal':
      return 15;
    case 'faible':
      return 5;
    default:
      return 5;
  }
}

async function getChargeScore(technicianId: string, chargeMaxJours: number): Promise<number> {
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay() + 1);
  startOfWeek.setHours(0, 0, 0, 0);

  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 4);
  endOfWeek.setHours(23, 59, 59, 999);

  const ticketsCount = await prisma.ticket.count({
    where: {
      technicianId,
      statut: { in: ['planifie', 'en_cours'] },
      plannedDate: {
        gte: startOfWeek,
        lte: endOfWeek,
      },
    },
  });

  const chargeRatio = ticketsCount / chargeMaxJours;
  const score = Math.max(0, (1 - chargeRatio) * 20);
  return Math.round(score * 10) / 10;
}

async function getHistoriqueScore(technicianId: string, client: string): Promise<number> {
  const existingTickets = await prisma.ticket.count({
    where: {
      technicianId,
      client,
    },
  });

  return existingTickets > 0 ? 10 : 0;
}

export interface ScoringResult {
  score: number;
  scoreDetail: ScoreDetail;
}

export async function scoreTicketTechnician(
  ticket: Ticket,
  technician: Technician
): Promise<ScoringResult | null> {
  const competencesRequises = parseJsonArray(ticket.competencesRequises);
  const competencesTechnicien = parseJsonArray(technician.competences);

  // Vérification des compétences requises - exclusion si manquantes
  const competencesManquantes = competencesRequises.filter(
    (comp) => !competencesTechnicien.includes(comp)
  );

  if (competencesManquantes.length > 0) {
    return null; // Technicien non éligible
  }

  // Calcul des scores
  const prioriteScore = getPrioriteScore(ticket.priorite);
  const slaScore = getSlaScore(ticket.slaDeadline);
  const chargeScore = await getChargeScore(technician.id, technician.chargeMaxJours);
  const historiqueScore = await getHistoriqueScore(technician.id, ticket.client);

  // Spécialisation: proportion de compétences requises que le technicien possède
  const specialisationScore =
    competencesRequises.length > 0
      ? Math.round((competencesRequises.length / Math.max(competencesRequises.length, 1)) * 15)
      : 5;

  const total = prioriteScore + slaScore + chargeScore + specialisationScore + historiqueScore;

  const raison = buildRaison(
    prioriteScore,
    slaScore,
    chargeScore,
    specialisationScore,
    historiqueScore,
    ticket,
    technician
  );

  return {
    score: Math.round(total * 10) / 10,
    scoreDetail: {
      prioriteScore,
      slaScore,
      chargeScore,
      specialisationScore,
      historiqueScore,
      total: Math.round(total * 10) / 10,
      raison,
    },
  };
}

function buildRaison(
  prioriteScore: number,
  slaScore: number,
  chargeScore: number,
  specialisationScore: number,
  historiqueScore: number,
  ticket: Ticket,
  technician: Technician
): string {
  const parts: string[] = [];

  if (prioriteScore >= 30) parts.push('Ticket urgent (+30pts)');
  else if (prioriteScore >= 15) parts.push('Priorité normale (+15pts)');

  if (slaScore >= 25) parts.push('SLA critique < 4h (+25pts)');
  else if (slaScore >= 20) parts.push('SLA urgent < 24h (+20pts)');
  else if (slaScore >= 15) parts.push('SLA proche < 48h (+15pts)');

  if (chargeScore >= 18) parts.push(`${technician.nom} très disponible (+${chargeScore}pts)`);
  else if (chargeScore >= 10) parts.push(`Charge modérée (+${chargeScore}pts)`);
  else parts.push(`Technicien chargé (+${chargeScore}pts)`);

  if (specialisationScore >= 15) parts.push('Compétences parfaitement adaptées (+15pts)');
  else if (specialisationScore >= 10) parts.push('Bonnes compétences (+' + specialisationScore + 'pts)');

  if (historiqueScore > 0) parts.push(`Connaissance client ${ticket.client} (+10pts)`);

  return parts.join('. ') + '.';
}

export async function checkOverlap(
  technicianId: string,
  proposedDate: Date,
  durationMin: number,
  excludeTicketId?: string
): Promise<boolean> {
  const proposedEnd = new Date(proposedDate.getTime() + durationMin * 60 * 1000);

  const existingTickets = await prisma.ticket.findMany({
    where: {
      technicianId,
      statut: { in: ['planifie', 'en_cours'] },
      plannedDate: { not: null },
      ...(excludeTicketId ? { id: { not: excludeTicketId } } : {}),
    },
  });

  for (const existingTicket of existingTickets) {
    if (!existingTicket.plannedDate || !existingTicket.plannedDurationMin) continue;

    const existingStart = existingTicket.plannedDate;
    const existingEnd = new Date(
      existingStart.getTime() + existingTicket.plannedDurationMin * 60 * 1000
    );

    // Vérifier le chevauchement
    if (proposedDate < existingEnd && proposedEnd > existingStart) {
      return true; // Chevauchement détecté
    }
  }

  return false;
}

export { parseJsonArray };
