import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Démarrage du seed...');

  // Nettoyage
  await prisma.proposal.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.technician.deleteMany();
  await prisma.log.deleteMany();

  // Création des techniciens
  const alice = await prisma.technician.create({
    data: {
      haloAgentId: 'HALO-AGENT-001',
      nom: 'Alice Martin',
      email: 'alice.martin@entreprise.fr',
      competences: JSON.stringify(['Réseau', 'Sécurité', 'Windows', 'VPN', 'Firewall']),
      chargeMaxJours: 5,
      actif: true,
    },
  });

  const bob = await prisma.technician.create({
    data: {
      haloAgentId: 'HALO-AGENT-002',
      nom: 'Bob Dupont',
      email: 'bob.dupont@entreprise.fr',
      competences: JSON.stringify(['Windows', 'Active Directory', 'Exchange', 'Office 365', 'PowerShell']),
      chargeMaxJours: 5,
      actif: true,
    },
  });

  const charlie = await prisma.technician.create({
    data: {
      haloAgentId: 'HALO-AGENT-003',
      nom: 'Charlie Leroy',
      email: 'charlie.leroy@entreprise.fr',
      competences: JSON.stringify(['Linux', 'Docker', 'Réseau', 'Kubernetes', 'Ansible']),
      chargeMaxJours: 5,
      actif: true,
    },
  });

  const diana = await prisma.technician.create({
    data: {
      haloAgentId: 'HALO-AGENT-004',
      nom: 'Diana Chen',
      email: 'diana.chen@entreprise.fr',
      competences: JSON.stringify(['Sécurité', 'Conformité', 'Active Directory', 'Audit', 'RGPD']),
      chargeMaxJours: 4,
      actif: true,
    },
  });

  console.log('Techniciens créés:', alice.nom, bob.nom, charlie.nom, diana.nom);

  const now = new Date();
  const inHours = (h: number) => new Date(now.getTime() + h * 60 * 60 * 1000);
  const inDays = (d: number) => new Date(now.getTime() + d * 24 * 60 * 60 * 1000);

  // Tickets urgents
  const ticket1 = await prisma.ticket.create({
    data: {
      haloId: 'HALO-TK-0001',
      titre: 'Panne firewall critique - accès internet coupé',
      description: 'Le firewall Fortinet du site principal est tombé en panne. Tout le trafic internet est interrompu. Impact sur 200 utilisateurs.',
      priorite: 'urgent',
      statut: 'ouvert',
      typeTicket: 'Incident',
      client: 'Société Générale Méditerranée',
      competencesRequises: JSON.stringify(['Réseau', 'Firewall']),
      slaDeadline: inHours(3),
    },
  });

  const ticket2 = await prisma.ticket.create({
    data: {
      haloId: 'HALO-TK-0002',
      titre: 'Violation sécurité détectée - accès non autorisé AD',
      description: 'Des connexions suspectes ont été détectées sur Active Directory. Possible compromission de compte admin. Audit de sécurité requis immédiatement.',
      priorite: 'urgent',
      statut: 'ouvert',
      typeTicket: 'Sécurité',
      client: 'Cabinet Médical Lacroix',
      competencesRequises: JSON.stringify(['Sécurité', 'Active Directory']),
      slaDeadline: inHours(6),
    },
  });

  // Tickets normaux
  const ticket3 = await prisma.ticket.create({
    data: {
      haloId: 'HALO-TK-0003',
      titre: 'Migration Exchange vers Office 365',
      description: 'Migration des boîtes mail Exchange 2016 vers Office 365. 50 utilisateurs concernés. Planification du weekend requis.',
      priorite: 'normal',
      statut: 'ouvert',
      typeTicket: 'Projet',
      client: 'Notaires Associés PACA',
      competencesRequises: JSON.stringify(['Exchange', 'Office 365']),
      slaDeadline: inDays(5),
    },
  });

  const ticket4 = await prisma.ticket.create({
    data: {
      haloId: 'HALO-TK-0004',
      titre: 'Déploiement infrastructure Docker',
      description: 'Mise en place d\'un cluster Docker pour les applications métiers. Configuration réseau, volumes et orchestration requises.',
      priorite: 'normal',
      statut: 'ouvert',
      typeTicket: 'Projet',
      client: 'StartupTech Lyon',
      competencesRequises: JSON.stringify(['Docker', 'Linux', 'Réseau']),
      slaDeadline: inDays(7),
    },
  });

  const ticket5 = await prisma.ticket.create({
    data: {
      haloId: 'HALO-TK-0005',
      titre: 'Audit conformité RGPD annuel',
      description: 'Audit complet de conformité RGPD. Vérification des traitements de données, registre des activités, mesures de sécurité.',
      priorite: 'normal',
      statut: 'ouvert',
      typeTicket: 'Audit',
      client: 'Clinique Sainte-Marie',
      competencesRequises: JSON.stringify(['Conformité', 'RGPD', 'Sécurité']),
      slaDeadline: inDays(10),
    },
  });

  const ticket6 = await prisma.ticket.create({
    data: {
      haloId: 'HALO-TK-0006',
      titre: 'Configuration VPN site-à-site',
      description: 'Mise en place d\'un VPN IPSec entre le siège et 3 agences distantes. Redondance et failover requis.',
      priorite: 'normal',
      statut: 'ouvert',
      typeTicket: 'Configuration',
      client: 'Groupe Immobilier Provençal',
      competencesRequises: JSON.stringify(['VPN', 'Réseau', 'Sécurité']),
      slaDeadline: inDays(4),
    },
  });

  // Tickets faibles + un planifié
  const ticket7 = await prisma.ticket.create({
    data: {
      haloId: 'HALO-TK-0007',
      titre: 'Mise à jour postes Windows 11',
      description: 'Déploiement des mises à jour cumulatives Windows 11 sur 30 postes. Intervention hors heures ouvrées recommandée.',
      priorite: 'faible',
      statut: 'planifie',
      typeTicket: 'Maintenance',
      client: 'Mairie de Cassis',
      competencesRequises: JSON.stringify(['Windows']),
      plannedDate: inDays(2),
      plannedDurationMin: 240,
      technicianId: bob.id,
      outlookEventId: 'OUTLOOK-EVT-001',
      slaDeadline: inDays(14),
    },
  });

  const ticket8 = await prisma.ticket.create({
    data: {
      haloId: 'HALO-TK-0008',
      titre: 'Formation utilisateurs PowerShell',
      description: 'Session de formation PowerShell pour les administrateurs système du client. Durée prévue: 4h.',
      priorite: 'faible',
      statut: 'ouvert',
      typeTicket: 'Formation',
      client: 'Notaires Associés PACA',
      competencesRequises: JSON.stringify(['Windows', 'PowerShell']),
      slaDeadline: inDays(21),
    },
  });

  console.log('Tickets créés:', ticket1.haloId, ticket2.haloId, ticket3.haloId, ticket4.haloId, ticket5.haloId, ticket6.haloId, ticket7.haloId, ticket8.haloId);

  // Propositions pour les tickets ouverts urgents
  const proposal1 = await prisma.proposal.create({
    data: {
      ticketId: ticket1.id,
      technicianId: alice.id,
      proposedDate: inHours(1),
      proposedDurationMin: 120,
      score: 88.5,
      scoreDetail: JSON.stringify({
        prioriteScore: 30,
        slaScore: 25,
        chargeScore: 18,
        specialisationScore: 15,
        historiqueScore: 0,
        total: 88.5,
        raison: 'Compétences Réseau et Firewall correspondantes. SLA critique < 4h. Disponibilité optimale.',
      }),
      statut: 'en_attente',
    },
  });

  const proposal2 = await prisma.proposal.create({
    data: {
      ticketId: ticket1.id,
      technicianId: charlie.id,
      proposedDate: inHours(2),
      proposedDurationMin: 120,
      score: 72.0,
      scoreDetail: JSON.stringify({
        prioriteScore: 30,
        slaScore: 25,
        chargeScore: 15,
        specialisationScore: 2,
        historiqueScore: 0,
        total: 72.0,
        raison: 'Compétences Réseau présentes. SLA critique. Moins spécialisé en Firewall.',
      }),
      statut: 'en_attente',
    },
  });

  const proposal3 = await prisma.proposal.create({
    data: {
      ticketId: ticket2.id,
      technicianId: diana.id,
      proposedDate: inHours(1),
      proposedDurationMin: 180,
      score: 92.0,
      scoreDetail: JSON.stringify({
        prioriteScore: 30,
        slaScore: 20,
        chargeScore: 20,
        specialisationScore: 15,
        historiqueScore: 7,
        total: 92.0,
        raison: 'Spécialiste Sécurité et Active Directory. SLA urgent. Connaissance client Clinique Sainte-Marie.',
      }),
      statut: 'en_attente',
    },
  });

  console.log('Propositions créées:', proposal1.id, proposal2.id, proposal3.id);

  // Logs initiaux
  await prisma.log.createMany({
    data: [
      {
        level: 'success',
        service: 'system',
        message: 'Application PlanniPSA démarrée',
        details: JSON.stringify({ version: '1.0.0', env: 'development' }),
      },
      {
        level: 'info',
        service: 'halo',
        message: 'Synchronisation HaloPSA simulée',
        details: JSON.stringify({ ticketsImportés: 8, nouveaux: 8, mis_a_jour: 0 }),
      },
      {
        level: 'success',
        service: 'planning',
        message: 'Propositions générées pour tickets urgents',
        details: JSON.stringify({ propositions: 3, tickets: 2 }),
      },
      {
        level: 'info',
        service: 'outlook',
        message: 'Événement Outlook créé: Mise à jour postes Windows 11',
        details: JSON.stringify({ outlookEventId: 'OUTLOOK-EVT-001', technicien: 'Bob Dupont' }),
      },
    ],
  });

  console.log('Seed terminé avec succès!');
}

main()
  .catch((e) => {
    console.error('Erreur seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
