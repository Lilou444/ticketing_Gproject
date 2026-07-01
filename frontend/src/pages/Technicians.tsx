import { useTechnicians } from '../hooks/useTechnicians';
import type { Technician } from '../types';

function TechnicianCard({ tech }: { tech: Technician }) {
  const pct = tech.pourcentageCharge ?? 0;
  const barColor =
    pct >= 80 ? 'bg-red-500' : pct >= 60 ? 'bg-orange-400' : 'bg-indigo-500';

  return (
    <div className={`bg-white rounded-xl border shadow-sm overflow-hidden ${tech.actif ? 'border-slate-200' : 'border-slate-100 opacity-60'}`}>
      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-semibold text-sm flex-shrink-0">
              {tech.nom.split(' ').map((n) => n[0]).join('').substring(0, 2)}
            </div>
            <div>
              <p className="font-semibold text-slate-800">{tech.nom}</p>
              <p className="text-xs text-slate-500">{tech.email}</p>
            </div>
          </div>
          <span className={`text-xs px-2.5 py-1 rounded-full font-medium flex-shrink-0 ${
            tech.actif ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'
          }`}>
            {tech.actif ? 'Actif' : 'Inactif'}
          </span>
        </div>

        {/* Compétences */}
        <div className="mb-4">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">Compétences</p>
          <div className="flex flex-wrap gap-1.5">
            {tech.competences.map((comp) => (
              <span key={comp} className="text-xs bg-indigo-50 text-indigo-700 border border-indigo-100 px-2.5 py-0.5 rounded-full">
                {comp}
              </span>
            ))}
          </div>
        </div>

        {/* Charge */}
        <div className="mt-auto">
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Charge semaine</p>
            <span className="text-xs font-medium text-slate-700">
              {tech.chargeActuelle ?? 0}/{tech.chargeMaxJours} jours
            </span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2.5">
            <div
              className={`h-2.5 rounded-full transition-all ${barColor}`}
              style={{ width: `${Math.min(pct, 100)}%` }}
            ></div>
          </div>
          <p className="text-xs text-slate-400 mt-1">{pct}% de capacité utilisée</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-slate-100">
          <div className="text-center">
            <p className="text-lg font-bold text-slate-800">{tech.ticketsPlanifies ?? 0}</p>
            <p className="text-xs text-slate-500">Tickets actifs</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-slate-800">{tech.chargeMaxJours}</p>
            <p className="text-xs text-slate-500">Capacité max (j/sem)</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Technicians() {
  const { data: technicians = [], isLoading, error } = useTechnicians();

  const actifs = technicians.filter((t) => t.actif);
  const inactifs = technicians.filter((t) => !t.actif);

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Techniciens</h1>
        <p className="text-slate-500 text-sm mt-1">
          {actifs.length} technicien(s) actif(s)
          {inactifs.length > 0 && `, ${inactifs.length} inactif(s)`}
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-64 bg-slate-200 rounded-xl animate-pulse"></div>
          ))}
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-xl p-6">
          <p className="text-red-700">Erreur de chargement. Vérifiez que le backend est démarré.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {technicians.map((tech) => (
            <TechnicianCard key={tech.id} tech={tech} />
          ))}
        </div>
      )}

      {/* Résumé compétences */}
      {technicians.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-800 mb-4">Couverture des compétences</h2>
          <div className="flex flex-wrap gap-2">
            {Array.from(new Set(technicians.flatMap((t) => t.competences))).sort().map((comp) => {
              const count = technicians.filter((t) => t.competences.includes(comp)).length;
              return (
                <div key={comp} className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-full px-3 py-1.5">
                  <span className="text-sm text-slate-700">{comp}</span>
                  <span className="text-xs bg-indigo-100 text-indigo-700 rounded-full w-5 h-5 flex items-center justify-center font-medium">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
