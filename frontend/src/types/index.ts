export interface Ticket {
  id: string;
  haloId: string;
  titre: string;
  description: string;
  priorite: 'urgent' | 'normal' | 'faible';
  statut: 'ouvert' | 'planifie' | 'en_cours' | 'realise' | 'annule';
  typeTicket: string;
  client: string;
  competencesRequises: string[];
  plannedDate?: string | null;
  plannedDurationMin?: number | null;
  technicianId?: string | null;
  outlookEventId?: string | null;
  slaDeadline?: string | null;
  createdAt: string;
  syncedAt?: string | null;
  technician?: Technician | null;
  proposals?: Proposal[];
}

export interface Technician {
  id: string;
  haloAgentId: string;
  nom: string;
  email: string;
  competences: string[];
  chargeMaxJours: number;
  actif: boolean;
  chargeActuelle?: number;
  ticketsPlanifies?: number;
  pourcentageCharge?: number;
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

export interface Proposal {
  id: string;
  ticketId: string;
  technicianId: string;
  proposedDate: string;
  proposedDurationMin: number;
  score: number;
  scoreDetail: ScoreDetail;
  statut: 'en_attente' | 'acceptee' | 'modifiee' | 'refusee';
  createdAt: string;
  validatedAt?: string | null;
  ticket?: Ticket;
  technician?: Technician;
}

export interface Log {
  id: string;
  level: 'info' | 'warning' | 'error' | 'success';
  service: 'halo' | 'outlook' | 'planning' | 'system';
  message: string;
  details?: string | null;
  createdAt: string;
}

export interface KPIData {
  ticketsOuverts: number;
  ticketsPlanifies: number;
  ticketsEnCours: number;
  ticketsRealises: number;
  ticketsAnnules: number;
  ticketsUrgents: number;
  propositionsEnAttente: number;
  tauxPlanification: number;
  chargeMoyenneTechniciens: number;
  derniereSync: string | null;
}

export interface ChargeData {
  id: string;
  nom: string;
  chargeActuelle: number;
  chargeMax: number;
  pourcentage: number;
}

export interface DashboardData {
  kpis: KPIData;
  chargesParTechnicien: ChargeData[];
  ticketsUrgentsRecents: {
    id: string;
    titre: string;
    client: string;
    slaDeadline: string | null;
    statut: string;
    technicien: string | null;
  }[];
}

export type UserRole = 'ADMIN' | 'PLANIFICATEUR' | 'TECHNICIEN';

export interface User {
  id: string;
  nom: string;
  role: UserRole;
  email: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: { message: string };
}
