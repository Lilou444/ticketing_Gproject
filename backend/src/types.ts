export interface TicketWithRelations {
  id: string;
  haloId: string;
  titre: string;
  description: string;
  priorite: 'urgent' | 'normal' | 'faible';
  statut: 'ouvert' | 'planifie' | 'en_cours' | 'realise' | 'annule';
  typeTicket: string;
  client: string;
  competencesRequises: string[];
  plannedDate?: Date | null;
  plannedDurationMin?: number | null;
  technicianId?: string | null;
  outlookEventId?: string | null;
  slaDeadline?: Date | null;
  createdAt: Date;
  syncedAt?: Date | null;
}

export interface ScoreDetail {
  prioriteScore: number;
  slaScore: number;
  chargeScore: number;
  specialisationScore: number;
  historiqueScore: number;
  total: number;
  raison: string;
}

export interface TechnicianWithLoad {
  id: string;
  haloAgentId: string;
  nom: string;
  email: string;
  competences: string[];
  chargeMaxJours: number;
  actif: boolean;
  chargeActuelle: number;
  ticketsPlanifies: number;
}

export interface KPIDashboard {
  ticketsOuverts: number;
  ticketsPlanifies: number;
  ticketsRealises: number;
  ticketsUrgents: number;
  propositionsEnAttente: number;
  tauxPlanification: number;
  chargeMoyenneTechniciens: number;
  derniereSync: string | null;
}

export interface HaloTicketMock {
  haloId: string;
  titre: string;
  description: string;
  priorite: string;
  typeTicket: string;
  client: string;
  competencesRequises: string[];
  slaDeadline?: Date;
}
