import { useDashboard } from '../hooks/useDashboard';
import { formatDistanceToNow, format } from 'date-fns';
import { fr } from 'date-fns/locale';

function KPICard({ title, value, subtitle, color }: { title: string; value: number | string; subtitle?: string; color: string }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
      <p className="text-sm font-medium text-slate-600">{title}</p>
      <p className={`text-3xl font-bold mt-1 ${color}`}>{value}</p>
      {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
    </div>
  );
}

function getSlaColor(slaDeadline: string | null): string {
  if (!slaDeadline) return 'text-slate-600';
  const diff = new Date(slaDeadline).getTime() - Date.now();
  const hours = diff / (1000 * 60 * 60);
  if (hours < 0) return 'text-red-700 font-bold';
  if (hours < 24) return 'text-red-600 font-semibold';
  if (hours < 72) return 'text-orange-600';
  return 'text-slate-600';
}

const statutLabels: Record<string, string> = {
  ouvert: 'Ouvert',
  planifie: 'Planifié',
  en_cours: 'En cours',
  realise: 'Réalisé',
  annule: 'Annulé',
};

export default function Dashboard() {
  const { data, isLoading, error } = useDashboard();

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-slate-200 rounded w-64"></div>
          <div className="grid grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 bg-slate-200 rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6">
          <p className="text-red-700 font-medium">Erreur de chargement du tableau de bord</p>
          <p className="text-red-600 text-sm mt-1">Vérifiez que le backend est démarré sur le port 3001.</p>
        </div>
      </div>
    );
  }

  const { kpis, chargesParTechnicien, ticketsUrgentsRecents } = data;

  return (
    <div className="p-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tableau de bord</h1>
          <p className="text-slate-500 text-sm mt-1">
            Vue d'ensemble de la planification
            {kpis.derniereSync && (
              <> &mdash; Dernière sync. {formatDistanceToNow(new Date(kpis.derniereSync), { addSuffix: true, locale: fr })}</>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-500 bg-green-50 border border-green-200 px-3 py-1.5 rounded-full">
          <span className="w-2 h-2 rounded-full bg-green-500 inline-block"></span>
          Systèmes opérationnels
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Tickets ouverts"
          value={kpis.ticketsOuverts}
          subtitle="En attente de planification"
          color="text-indigo-600"
        />
        <KPICard
          title="Tickets planifiés"
          value={kpis.ticketsPlanifies + kpis.ticketsEnCours}
          subtitle={`Taux: ${kpis.tauxPlanification}%`}
          color="text-blue-600"
        />
        <KPICard
          title="Tickets réalisés"
          value={kpis.ticketsRealises}
          subtitle="Cette semaine"
          color="text-green-600"
        />
        <KPICard
          title="Urgents actifs"
          value={kpis.ticketsUrgents}
          subtitle={kpis.ticketsUrgents > 0 ? 'Attention requise' : 'Aucun en attente'}
          color={kpis.ticketsUrgents > 0 ? 'text-red-600' : 'text-slate-600'}
        />
      </div>

      {/* Second row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Charge par technicien */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-800 mb-4">Charge des techniciens (semaine)</h2>
          {chargesParTechnicien.length === 0 ? (
            <p className="text-slate-500 text-sm">Aucun technicien disponible</p>
          ) : (
            <div className="space-y-4">
              {chargesParTechnicien.map((tech) => (
                <div key={tech.id}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm font-medium text-slate-700">{tech.nom}</span>
                    <span className="text-sm text-slate-500">
                      {tech.chargeActuelle}/{tech.chargeMax} jours
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2.5">
                    <div
                      className={`h-2.5 rounded-full transition-all ${
                        tech.pourcentage >= 80
                          ? 'bg-red-500'
                          : tech.pourcentage >= 60
                          ? 'bg-orange-400'
                          : 'bg-indigo-500'
                      }`}
                      style={{ width: `${Math.min(tech.pourcentage, 100)}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{tech.pourcentage}% de charge</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Tickets urgents */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-800 mb-4">Tickets urgents prioritaires</h2>
          {ticketsUrgentsRecents.length === 0 ? (
            <div className="flex items-center gap-3 p-4 bg-green-50 rounded-lg border border-green-100">
              <svg className="w-5 h-5 text-green-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-green-700 text-sm font-medium">Aucun ticket urgent en attente</p>
            </div>
          ) : (
            <div className="space-y-3">
              {ticketsUrgentsRecents.map((ticket) => (
                <div key={ticket.id} className="flex items-start gap-3 p-3 rounded-lg border border-slate-100 hover:bg-slate-50 transition-colors">
                  <span className="inline-flex w-2 h-2 rounded-full bg-red-500 mt-2 flex-shrink-0"></span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">{ticket.titre}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{ticket.client}</p>
                    {ticket.slaDeadline && (
                      <p className={`text-xs mt-1 ${getSlaColor(ticket.slaDeadline)}`}>
                        SLA: {format(new Date(ticket.slaDeadline), 'dd/MM HH:mm', { locale: fr })}
                        {' '}({formatDistanceToNow(new Date(ticket.slaDeadline), { addSuffix: true, locale: fr })})
                      </p>
                    )}
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${
                    ticket.statut === 'planifie'
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-orange-100 text-orange-700'
                  }`}>
                    {statutLabels[ticket.statut] ?? ticket.statut}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Stats additionnelles */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900">{kpis.propositionsEnAttente}</p>
            <p className="text-sm text-slate-500">Propositions en attente</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900">{kpis.tauxPlanification}%</p>
            <p className="text-sm text-slate-500">Taux de planification</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900">{kpis.chargeMoyenneTechniciens}%</p>
            <p className="text-sm text-slate-500">Charge moyenne équipe</p>
          </div>
        </div>
      </div>
    </div>
  );
}
