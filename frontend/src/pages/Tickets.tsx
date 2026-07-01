import { useState } from 'react';
import { useTickets } from '../hooks/useTickets';
import { formatDistanceToNow, format } from 'date-fns';
import { fr } from 'date-fns/locale';
import type { Ticket } from '../types';

const prioriteBadge: Record<string, string> = {
  urgent: 'bg-red-100 text-red-700 border border-red-200',
  normal: 'bg-orange-100 text-orange-700 border border-orange-200',
  faible: 'bg-green-100 text-green-700 border border-green-200',
};

const prioriteLabel: Record<string, string> = {
  urgent: 'Urgent',
  normal: 'Normal',
  faible: 'Faible',
};

const statutBadge: Record<string, string> = {
  ouvert: 'bg-slate-100 text-slate-700',
  planifie: 'bg-blue-100 text-blue-700',
  en_cours: 'bg-indigo-100 text-indigo-700',
  realise: 'bg-green-100 text-green-700',
  annule: 'bg-red-100 text-red-600',
};

const statutLabel: Record<string, string> = {
  ouvert: 'Ouvert',
  planifie: 'Planifié',
  en_cours: 'En cours',
  realise: 'Réalisé',
  annule: 'Annulé',
};

function SlaBadge({ slaDeadline }: { slaDeadline: string | null | undefined }) {
  if (!slaDeadline) return <span className="text-slate-400 text-xs">–</span>;

  const diff = new Date(slaDeadline).getTime() - Date.now();
  const hours = diff / (1000 * 60 * 60);

  const color =
    hours < 0
      ? 'bg-red-100 text-red-800 border border-red-300'
      : hours < 24
      ? 'bg-red-100 text-red-700 border border-red-200'
      : hours < 72
      ? 'bg-orange-100 text-orange-700 border border-orange-200'
      : 'bg-slate-100 text-slate-600';

  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${color}`}>
      {hours < 0
        ? `Dépassé ${formatDistanceToNow(new Date(slaDeadline), { locale: fr })}`
        : format(new Date(slaDeadline), 'dd/MM HH:mm')}
    </span>
  );
}

function TicketRow({ ticket }: { ticket: Ticket }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <tr
        className="hover:bg-slate-50 cursor-pointer transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <td className="px-4 py-3">
          <span className="text-xs font-mono text-slate-500">{ticket.haloId}</span>
        </td>
        <td className="px-4 py-3">
          <p className="text-sm font-medium text-slate-800 max-w-xs truncate">{ticket.titre}</p>
          <p className="text-xs text-slate-500 truncate max-w-xs">{ticket.client}</p>
        </td>
        <td className="px-4 py-3">
          <span className="text-sm text-slate-600">{ticket.typeTicket}</span>
        </td>
        <td className="px-4 py-3">
          <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${prioriteBadge[ticket.priorite] ?? ''}`}>
            {prioriteLabel[ticket.priorite] ?? ticket.priorite}
          </span>
        </td>
        <td className="px-4 py-3">
          <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statutBadge[ticket.statut] ?? ''}`}>
            {statutLabel[ticket.statut] ?? ticket.statut}
          </span>
        </td>
        <td className="px-4 py-3">
          <SlaBadge slaDeadline={ticket.slaDeadline} />
        </td>
        <td className="px-4 py-3">
          {ticket.technician ? (
            <span className="text-sm text-slate-700">{ticket.technician.nom}</span>
          ) : (
            <span className="text-xs text-slate-400">Non assigné</span>
          )}
        </td>
        <td className="px-4 py-3">
          <div className="flex flex-wrap gap-1">
            {ticket.competencesRequises.slice(0, 2).map((comp) => (
              <span key={comp} className="text-xs bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded">
                {comp}
              </span>
            ))}
            {ticket.competencesRequises.length > 2 && (
              <span className="text-xs bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                +{ticket.competencesRequises.length - 2}
              </span>
            )}
          </div>
        </td>
      </tr>
      {expanded && (
        <tr className="bg-indigo-50/30">
          <td colSpan={8} className="px-6 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1">Description</p>
                <p className="text-sm text-slate-700">{ticket.description}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {ticket.plannedDate && (
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1">Date planifiée</p>
                    <p className="text-sm text-slate-700">{format(new Date(ticket.plannedDate), 'dd/MM/yyyy HH:mm')}</p>
                  </div>
                )}
                {ticket.plannedDurationMin && (
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1">Durée</p>
                    <p className="text-sm text-slate-700">{ticket.plannedDurationMin} min</p>
                  </div>
                )}
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1">Compétences requises</p>
                  <div className="flex flex-wrap gap-1">
                    {ticket.competencesRequises.map((comp) => (
                      <span key={comp} className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">
                        {comp}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

export default function Tickets() {
  const [filters, setFilters] = useState({
    statut: '',
    priorite: '',
    typeTicket: '',
  });

  const { data: tickets = [], isLoading, error } = useTickets({
    statut: filters.statut || undefined,
    priorite: filters.priorite || undefined,
    typeTicket: filters.typeTicket || undefined,
  });

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Tickets</h1>
        <p className="text-slate-500 text-sm mt-1">{tickets.length} ticket(s) trouvé(s)</p>
      </div>

      {/* Filtres */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-slate-700">Statut</label>
            <select
              value={filters.statut}
              onChange={(e) => setFilters({ ...filters, statut: e.target.value })}
              className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 text-slate-700 bg-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
            >
              <option value="">Tous</option>
              <option value="ouvert">Ouvert</option>
              <option value="planifie">Planifié</option>
              <option value="en_cours">En cours</option>
              <option value="realise">Réalisé</option>
              <option value="annule">Annulé</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-slate-700">Priorité</label>
            <select
              value={filters.priorite}
              onChange={(e) => setFilters({ ...filters, priorite: e.target.value })}
              className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 text-slate-700 bg-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
            >
              <option value="">Toutes</option>
              <option value="urgent">Urgent</option>
              <option value="normal">Normal</option>
              <option value="faible">Faible</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-slate-700">Type</label>
            <select
              value={filters.typeTicket}
              onChange={(e) => setFilters({ ...filters, typeTicket: e.target.value })}
              className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 text-slate-700 bg-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
            >
              <option value="">Tous</option>
              <option value="Incident">Incident</option>
              <option value="Projet">Projet</option>
              <option value="Audit">Audit</option>
              <option value="Conformité">Conformité</option>
              <option value="Configuration">Configuration</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Formation">Formation</option>
              <option value="Sécurité">Sécurité</option>
            </select>
          </div>

          {(filters.statut || filters.priorite || filters.typeTicket) && (
            <button
              onClick={() => setFilters({ statut: '', priorite: '', typeTicket: '' })}
              className="text-sm text-slate-500 hover:text-slate-700 flex items-center gap-1"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
              Effacer filtres
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center">
            <div className="animate-spin w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full mx-auto"></div>
            <p className="text-slate-500 text-sm mt-3">Chargement des tickets...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <p className="text-red-600">Erreur de chargement. Vérifiez que le backend est démarré.</p>
          </div>
        ) : tickets.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-slate-500">Aucun ticket trouvé avec ces critères.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="px-4 py-3 text-xs font-semibold text-slate-600 uppercase tracking-wide">ID Halo</th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-600 uppercase tracking-wide">Titre / Client</th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-600 uppercase tracking-wide">Type</th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-600 uppercase tracking-wide">Priorité</th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-600 uppercase tracking-wide">Statut</th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-600 uppercase tracking-wide">SLA</th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-600 uppercase tracking-wide">Technicien</th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-600 uppercase tracking-wide">Compétences</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tickets.map((ticket) => (
                  <TicketRow key={ticket.id} ticket={ticket} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
