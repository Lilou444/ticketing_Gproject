import { scoreTicketTechnician, checkOverlap } from '../src/services/scoringService';
import { PrismaClient } from '@prisma/client';

// Mock Prisma
jest.mock('@prisma/client', () => {
  const mockPrisma = {
    ticket: {
      count: jest.fn(),
      findMany: jest.fn(),
    },
  };
  return {
    PrismaClient: jest.fn(() => mockPrisma),
  };
});

const mockPrisma = new PrismaClient() as jest.Mocked<PrismaClient>;

function createMockTicket(overrides: Partial<{
  id: string;
  priorite: string;
  slaDeadline: Date | null;
  client: string;
  competencesRequises: string;
  typeTicket: string;
}> = {}) {
  return {
    id: 'ticket-001',
    haloId: 'HALO-TK-TEST',
    titre: 'Test Ticket',
    description: 'Description test',
    priorite: overrides.priorite ?? 'normal',
    statut: 'ouvert',
    typeTicket: overrides.typeTicket ?? 'Incident',
    client: overrides.client ?? 'Client Test',
    competencesRequises: overrides.competencesRequises ?? JSON.stringify(['Réseau']),
    plannedDate: null,
    plannedDurationMin: null,
    technicianId: null,
    outlookEventId: null,
    slaDeadline: overrides.slaDeadline !== undefined ? overrides.slaDeadline : null,
    createdAt: new Date(),
    syncedAt: null,
  };
}

function createMockTechnician(overrides: Partial<{
  id: string;
  competences: string;
  chargeMaxJours: number;
}> = {}) {
  return {
    id: overrides.id ?? 'tech-001',
    haloAgentId: 'HALO-AGENT-TEST',
    nom: 'Tech Test',
    email: 'tech@test.fr',
    competences: overrides.competences ?? JSON.stringify(['Réseau', 'Sécurité']),
    chargeMaxJours: overrides.chargeMaxJours ?? 5,
    actif: true,
  };
}

describe('Moteur de scoring - Tests unitaires', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Par défaut: 0 tickets cette semaine, 0 tickets client
    (mockPrisma.ticket.count as jest.Mock).mockResolvedValue(0);
    (mockPrisma.ticket.findMany as jest.Mock).mockResolvedValue([]);
  });

  describe('Score priorité', () => {
    it('doit donner 30 points pour un ticket urgent', async () => {
      const ticket = createMockTicket({ priorite: 'urgent' });
      const technician = createMockTechnician();

      const result = await scoreTicketTechnician(ticket, technician);

      expect(result).not.toBeNull();
      expect(result!.scoreDetail.prioriteScore).toBe(30);
    });

    it('doit donner 15 points pour un ticket normal', async () => {
      const ticket = createMockTicket({ priorite: 'normal' });
      const technician = createMockTechnician();

      const result = await scoreTicketTechnician(ticket, technician);

      expect(result).not.toBeNull();
      expect(result!.scoreDetail.prioriteScore).toBe(15);
    });

    it('doit donner 5 points pour un ticket faible', async () => {
      const ticket = createMockTicket({ priorite: 'faible' });
      const technician = createMockTechnician();

      const result = await scoreTicketTechnician(ticket, technician);

      expect(result).not.toBeNull();
      expect(result!.scoreDetail.prioriteScore).toBe(5);
    });
  });

  describe('Score SLA', () => {
    it('doit donner 25 points quand le SLA est inférieur à 4h', async () => {
      const slaDeadline = new Date(Date.now() + 2 * 60 * 60 * 1000); // dans 2h
      const ticket = createMockTicket({ slaDeadline });
      const technician = createMockTechnician();

      const result = await scoreTicketTechnician(ticket, technician);

      expect(result).not.toBeNull();
      expect(result!.scoreDetail.slaScore).toBe(25);
    });

    it('doit donner 20 points quand le SLA est entre 4h et 24h', async () => {
      const slaDeadline = new Date(Date.now() + 12 * 60 * 60 * 1000); // dans 12h
      const ticket = createMockTicket({ slaDeadline });
      const technician = createMockTechnician();

      const result = await scoreTicketTechnician(ticket, technician);

      expect(result).not.toBeNull();
      expect(result!.scoreDetail.slaScore).toBe(20);
    });

    it('doit donner 5 points quand il n\'y a pas de SLA', async () => {
      const ticket = createMockTicket({ slaDeadline: null });
      const technician = createMockTechnician();

      const result = await scoreTicketTechnician(ticket, technician);

      expect(result).not.toBeNull();
      expect(result!.scoreDetail.slaScore).toBe(5);
    });
  });

  describe('Exclusion par compétences', () => {
    it('doit retourner null quand le technicien manque une compétence requise', async () => {
      const ticket = createMockTicket({
        competencesRequises: JSON.stringify(['Réseau', 'Kubernetes']),
      });
      const technician = createMockTechnician({
        competences: JSON.stringify(['Réseau', 'Windows']), // Pas Kubernetes
      });

      const result = await scoreTicketTechnician(ticket, technician);

      expect(result).toBeNull();
    });

    it('doit retourner un score quand le technicien a toutes les compétences', async () => {
      const ticket = createMockTicket({
        competencesRequises: JSON.stringify(['Réseau', 'Sécurité']),
      });
      const technician = createMockTechnician({
        competences: JSON.stringify(['Réseau', 'Sécurité', 'Windows']),
      });

      const result = await scoreTicketTechnician(ticket, technician);

      expect(result).not.toBeNull();
      expect(result!.score).toBeGreaterThan(0);
    });

    it('doit retourner null quand le technicien n\'a aucune compétence requise', async () => {
      const ticket = createMockTicket({
        competencesRequises: JSON.stringify(['Docker', 'Kubernetes']),
      });
      const technician = createMockTechnician({
        competences: JSON.stringify(['Windows', 'Active Directory']),
      });

      const result = await scoreTicketTechnician(ticket, technician);

      expect(result).toBeNull();
    });
  });

  describe('Score spécialisation', () => {
    it('doit donner 15 points quand toutes les compétences correspondent', async () => {
      const ticket = createMockTicket({
        competencesRequises: JSON.stringify(['Réseau', 'Sécurité']),
      });
      const technician = createMockTechnician({
        competences: JSON.stringify(['Réseau', 'Sécurité']),
      });

      const result = await scoreTicketTechnician(ticket, technician);

      expect(result).not.toBeNull();
      expect(result!.scoreDetail.specialisationScore).toBe(15);
    });
  });

  describe('Score charge technicien', () => {
    it('doit donner 20 points quand le technicien n\'a aucun ticket cette semaine', async () => {
      (mockPrisma.ticket.count as jest.Mock).mockResolvedValue(0);

      const ticket = createMockTicket();
      const technician = createMockTechnician({ chargeMaxJours: 5 });

      const result = await scoreTicketTechnician(ticket, technician);

      expect(result).not.toBeNull();
      expect(result!.scoreDetail.chargeScore).toBe(20);
    });

    it('doit donner 0 points quand le technicien est à capacité maximale', async () => {
      (mockPrisma.ticket.count as jest.Mock)
        .mockResolvedValueOnce(5) // 5 tickets cette semaine pour la charge
        .mockResolvedValue(0); // 0 pour historique client

      const ticket = createMockTicket();
      const technician = createMockTechnician({ chargeMaxJours: 5 });

      const result = await scoreTicketTechnician(ticket, technician);

      expect(result).not.toBeNull();
      expect(result!.scoreDetail.chargeScore).toBe(0);
    });
  });

  describe('Score historique client', () => {
    it('doit donner +10 points si le technicien a déjà travaillé pour ce client', async () => {
      (mockPrisma.ticket.count as jest.Mock)
        .mockResolvedValueOnce(0) // charge semaine
        .mockResolvedValueOnce(3); // 3 tickets pour ce client

      const ticket = createMockTicket({ client: 'Client Fidèle SA' });
      const technician = createMockTechnician();

      const result = await scoreTicketTechnician(ticket, technician);

      expect(result).not.toBeNull();
      expect(result!.scoreDetail.historiqueScore).toBe(10);
    });

    it('doit donner 0 point si le technicien n\'a jamais travaillé pour ce client', async () => {
      (mockPrisma.ticket.count as jest.Mock).mockResolvedValue(0);

      const ticket = createMockTicket({ client: 'Nouveau Client' });
      const technician = createMockTechnician();

      const result = await scoreTicketTechnician(ticket, technician);

      expect(result).not.toBeNull();
      expect(result!.scoreDetail.historiqueScore).toBe(0);
    });
  });

  describe('Détection de chevauchements', () => {
    it('doit détecter un chevauchement d\'interventions', async () => {
      const existingStart = new Date(Date.now() + 2 * 60 * 60 * 1000);
      const existingTicket = {
        id: 'existing-ticket',
        plannedDate: existingStart,
        plannedDurationMin: 120, // 2h
        statut: 'planifie',
      };

      (mockPrisma.ticket.findMany as jest.Mock).mockResolvedValue([existingTicket]);

      // Proposer un créneau qui chevauche: 1h après le début (dans le milieu de l'intervention existante)
      const proposedDate = new Date(existingStart.getTime() + 60 * 60 * 1000);
      const result = await checkOverlap('tech-001', proposedDate, 60);

      expect(result).toBe(true);
    });

    it('ne doit pas détecter de chevauchement pour des créneaux consécutifs', async () => {
      const existingStart = new Date(Date.now() + 2 * 60 * 60 * 1000);
      const existingTicket = {
        id: 'existing-ticket',
        plannedDate: existingStart,
        plannedDurationMin: 60, // 1h
        statut: 'planifie',
      };

      (mockPrisma.ticket.findMany as jest.Mock).mockResolvedValue([existingTicket]);

      // Proposer un créneau qui commence exactement après la fin de l'existant
      const proposedDate = new Date(existingStart.getTime() + 60 * 60 * 1000 + 1);
      const result = await checkOverlap('tech-001', proposedDate, 60);

      expect(result).toBe(false);
    });
  });
});
