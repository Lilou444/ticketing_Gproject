import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import frLocale from '@fullcalendar/core/locales/fr';
import { useTickets } from '../hooks/useTickets';
import { useTechnicians } from '../hooks/useTechnicians';
import type { EventInput } from '@fullcalendar/core';

const TECHNICIAN_COLORS = [
  '#4f46e5', // indigo
  '#0891b2', // cyan
  '#059669', // green
  '#d97706', // amber
  '#dc2626', // red
  '#7c3aed', // violet
  '#db2777', // pink
];

export default function Planning() {
  const { data: tickets = [] } = useTickets({ statut: 'planifie' });
  const { data: technicians = [] } = useTechnicians();

  const techColorMap: Record<string, string> = {};
  technicians.forEach((tech, index) => {
    techColorMap[tech.id] = TECHNICIAN_COLORS[index % TECHNICIAN_COLORS.length] ?? '#4f46e5';
  });

  const events: EventInput[] = tickets
    .filter((t) => t.plannedDate && t.plannedDurationMin)
    .map((ticket) => {
      const start = new Date(ticket.plannedDate!);
      const end = new Date(start.getTime() + (ticket.plannedDurationMin ?? 120) * 60 * 1000);
      const color = ticket.technicianId ? (techColorMap[ticket.technicianId] ?? '#4f46e5') : '#94a3b8';

      return {
        id: ticket.id,
        title: `${ticket.titre} — ${ticket.technician?.nom ?? 'Non assigné'}`,
        start,
        end,
        backgroundColor: color,
        borderColor: color,
        extendedProps: {
          ticket,
          technicien: ticket.technician?.nom,
          client: ticket.client,
          haloId: ticket.haloId,
          priorite: ticket.priorite,
        },
      };
    });

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Planning des interventions</h1>
          <p className="text-slate-500 text-sm mt-1">{events.length} intervention(s) planifiée(s)</p>
        </div>
      </div>

      {/* Légende techniciens */}
      {technicians.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <p className="text-sm font-medium text-slate-700 mb-3">Légende techniciens</p>
          <div className="flex flex-wrap gap-3">
            {technicians.map((tech, index) => (
              <div key={tech.id} className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: TECHNICIAN_COLORS[index % TECHNICIAN_COLORS.length] }}
                ></span>
                <span className="text-sm text-slate-700">{tech.nom}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Calendar */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="timeGridWeek"
          locale={frLocale}
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek,timeGridDay',
          }}
          events={events}
          height="auto"
          slotMinTime="07:00:00"
          slotMaxTime="20:00:00"
          allDaySlot={false}
          weekends={false}
          eventClick={(info) => {
            const props = info.event.extendedProps as {
              haloId: string;
              client: string;
              technicien: string;
              priorite: string;
            };
            alert(
              `Ticket: ${props.haloId}\nClient: ${props.client}\nTechnicien: ${props.technicien}\nPriorité: ${props.priorite}`
            );
          }}
          eventDidMount={(info) => {
            const props = info.event.extendedProps as {
              haloId: string;
              client: string;
              technicien: string;
            };
            info.el.title = `${props.haloId} — ${props.client} (${props.technicien})`;
          }}
          nowIndicator={true}
          slotDuration="00:30:00"
          eventMinHeight={30}
        />
      </div>

      {events.length === 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
          Aucune intervention planifiée. Acceptez des propositions depuis la page "Propositions" pour les voir ici.
        </div>
      )}
    </div>
  );
}
