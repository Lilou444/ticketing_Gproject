import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

interface OutlookEventData {
  subject: string;
  start: Date;
  end: Date;
  attendees: string[];
  body?: string;
  location?: string;
}

export async function createEvent(data: OutlookEventData): Promise<string> {
  // Simulation de l'appel API Microsoft Graph
  await new Promise((resolve) => setTimeout(resolve, 150));

  const fakeEventId = `OUTLOOK-EVT-${uuidv4().substring(0, 8).toUpperCase()}`;

  await prisma.log.create({
    data: {
      level: 'success',
      service: 'outlook',
      message: `Événement Outlook créé: ${data.subject}`,
      details: JSON.stringify({
        eventId: fakeEventId,
        start: data.start,
        end: data.end,
        attendees: data.attendees,
      }),
    },
  });

  return fakeEventId;
}

export async function updateEvent(eventId: string, data: Partial<OutlookEventData>): Promise<void> {
  // Simulation de la mise à jour via API Microsoft Graph
  await new Promise((resolve) => setTimeout(resolve, 120));

  await prisma.log.create({
    data: {
      level: 'info',
      service: 'outlook',
      message: `Événement Outlook mis à jour: ${eventId}`,
      details: JSON.stringify({
        eventId,
        modifications: data,
      }),
    },
  });
}

export async function deleteEvent(eventId: string): Promise<void> {
  // Simulation de la suppression via API Microsoft Graph
  await new Promise((resolve) => setTimeout(resolve, 100));

  await prisma.log.create({
    data: {
      level: 'info',
      service: 'outlook',
      message: `Événement Outlook supprimé: ${eventId}`,
      details: JSON.stringify({ eventId }),
    },
  });
}
