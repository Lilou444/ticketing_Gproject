import { PrismaClient } from '@prisma/client';
import { HaloTicketMock } from '../types';

const prisma = new PrismaClient();

const MOCK_TICKETS: HaloTicketMock[] = [
  {
    haloId: 'HALO-TK-SYNC-001',
    titre: 'Remplacement switch réseau salle serveurs',
    description: 'Switch HP Aruba défaillant dans la salle serveurs. Ports en erreur détectés. Remplacement urgent nécessaire.',
    priorite: 'urgent',
    typeTicket: 'Incident',
    client: 'BTP Constructions Modernes',
    competencesRequises: ['Réseau'],
    slaDeadline: new Date(Date.now() + 8 * 60 * 60 * 1000),
  },
  {
    haloId: 'HALO-TK-SYNC-002',
    titre: 'Déploiement Kubernetes cluster production',
    description: 'Migration de l\'infrastructure de conteneurs vers Kubernetes. Configuration des namespaces, RBAC et ingress controllers.',
    priorite: 'normal',
    typeTicket: 'Projet',
    client: 'E-commerce Solutions',
    competencesRequises: ['Docker', 'Kubernetes', 'Linux'],
    slaDeadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
  },
  {
    haloId: 'HALO-TK-SYNC-003',
    titre: 'Mise en conformité données santé HDS',
    description: 'Certification Hébergeur Données de Santé. Audit des processus, chiffrement, traçabilité et procédures de sauvegarde.',
    priorite: 'normal',
    typeTicket: 'Conformité',
    client: 'Cabinet Médical Lacroix',
    competencesRequises: ['Conformité', 'Sécurité', 'RGPD'],
    slaDeadline: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
  },
];

export async function syncTickets(): Promise<{ imported: number; updated: number; errors: number }> {
  let imported = 0;
  let updated = 0;
  let errors = 0;

  await prisma.log.create({
    data: {
      level: 'info',
      service: 'halo',
      message: 'Début de synchronisation HaloPSA',
      details: JSON.stringify({ ticketsDisponibles: MOCK_TICKETS.length }),
    },
  });

  for (const mockTicket of MOCK_TICKETS) {
    try {
      const existing = await prisma.ticket.findUnique({
        where: { haloId: mockTicket.haloId },
      });

      if (existing) {
        await prisma.ticket.update({
          where: { haloId: mockTicket.haloId },
          data: {
            titre: mockTicket.titre,
            description: mockTicket.description,
            priorite: mockTicket.priorite,
            syncedAt: new Date(),
          },
        });
        updated++;
      } else {
        await prisma.ticket.create({
          data: {
            haloId: mockTicket.haloId,
            titre: mockTicket.titre,
            description: mockTicket.description,
            priorite: mockTicket.priorite,
            statut: 'ouvert',
            typeTicket: mockTicket.typeTicket,
            client: mockTicket.client,
            competencesRequises: JSON.stringify(mockTicket.competencesRequises),
            slaDeadline: mockTicket.slaDeadline,
            syncedAt: new Date(),
          },
        });
        imported++;
      }
    } catch (err) {
      errors++;
      await prisma.log.create({
        data: {
          level: 'error',
          service: 'halo',
          message: `Erreur import ticket ${mockTicket.haloId}`,
          details: JSON.stringify({ error: err instanceof Error ? err.message : String(err) }),
        },
      });
    }
  }

  await prisma.log.create({
    data: {
      level: 'success',
      service: 'halo',
      message: 'Synchronisation HaloPSA terminée',
      details: JSON.stringify({ importés: imported, mis_a_jour: updated, erreurs: errors }),
    },
  });

  return { imported, updated, errors };
}

export async function updateTicketStatus(
  haloId: string,
  status: string,
  note: string
): Promise<void> {
  // Simulation de l'appel API HaloPSA
  await new Promise((resolve) => setTimeout(resolve, 100));

  await prisma.log.create({
    data: {
      level: 'info',
      service: 'halo',
      message: `Statut ticket ${haloId} mis à jour: ${status}`,
      details: JSON.stringify({ haloId, status, note }),
    },
  });
}

export async function addInternalNote(haloId: string, note: string): Promise<void> {
  // Simulation de l'appel API HaloPSA
  await new Promise((resolve) => setTimeout(resolve, 80));

  await prisma.log.create({
    data: {
      level: 'info',
      service: 'halo',
      message: `Note interne ajoutée sur ticket ${haloId}`,
      details: JSON.stringify({ haloId, note: note.substring(0, 100) }),
    },
  });
}
