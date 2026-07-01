import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { syncApi, proposalsApi } from '../services/api';
import { useLogs } from '../hooks/useLogs';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const logLevelStyles: Record<string, string> = {
  info: 'bg-blue-50 border-blue-200 text-blue-800',
  success: 'bg-green-50 border-green-200 text-green-800',
  warning: 'bg-amber-50 border-amber-200 text-amber-800',
  error: 'bg-red-50 border-red-200 text-red-800',
};

const logLevelIcons: Record<string, string> = {
  info: 'ℹ',
  success: '✓',
  warning: '⚠',
  error: '✗',
};

const serviceLabels: Record<string, string> = {
  halo: 'HaloPSA',
  outlook: 'Outlook',
  planning: 'Planning',
  system: 'Système',
};

function ServiceStatus({ name, status }: { name: string; status: 'ok' | 'error' | 'loading' }) {
  return (
    <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200">
      <div className="flex items-center gap-3">
        <div className={`w-2.5 h-2.5 rounded-full ${
          status === 'ok' ? 'bg-green-500' : status === 'error' ? 'bg-red-500' : 'bg-amber-400 animate-pulse'
        }`}></div>
        <span className="text-sm font-medium text-slate-700">{name}</span>
      </div>
      <span className={`text-xs font-medium ${
        status === 'ok' ? 'text-green-700' : status === 'error' ? 'text-red-700' : 'text-amber-700'
      }`}>
        {status === 'ok' ? 'Opérationnel' : status === 'error' ? 'Erreur' : 'En cours...'}
      </span>
    </div>
  );
}

export default function Admin() {
  const queryClient = useQueryClient();
  const [syncResult, setSyncResult] = useState<{ imported: number; updated: number; errors: number } | null>(null);
  const [genResult, setGenResult] = useState<number | null>(null);

  const { data: logs = [], isLoading: logsLoading } = useLogs({ limit: 30 }, 5000);

  const syncMutation = useMutation({
    mutationFn: () => syncApi.syncHalo(),
    onSuccess: (res) => {
      setSyncResult(res.data.data ?? null);
      void queryClient.invalidateQueries({ queryKey: ['tickets'] });
      void queryClient.invalidateQueries({ queryKey: ['logs'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const generateMutation = useMutation({
    mutationFn: () => proposalsApi.generate(),
    onSuccess: (res) => {
      setGenResult(res.data.data?.propositionsGenerees ?? 0);
      void queryClient.invalidateQueries({ queryKey: ['proposals'] });
      void queryClient.invalidateQueries({ queryKey: ['logs'] });
    },
  });

  return (
    <div className="p-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Administration</h1>
        <p className="text-slate-500 text-sm mt-1">Synchronisation et gestion du système PlanniPSA</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Actions */}
        <div className="space-y-4">
          {/* Sync HaloPSA */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-start gap-4 mb-4">
              <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold text-slate-800">Synchroniser HaloPSA</h3>
                <p className="text-sm text-slate-500 mt-0.5">
                  Importe les nouveaux tickets depuis HaloPSA (simulation)
                </p>
              </div>
            </div>

            <button
              onClick={() => { setSyncResult(null); syncMutation.mutate(); }}
              disabled={syncMutation.isPending}
              className="w-full py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {syncMutation.isPending ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Synchronisation en cours...
                </>
              ) : (
                'Lancer la synchronisation'
              )}
            </button>

            {syncResult && (
              <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-800">
                Synchronisation terminée: {syncResult.imported} importé(s), {syncResult.updated} mis à jour, {syncResult.errors} erreur(s)
              </div>
            )}
            {syncMutation.isError && (
              <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
                Erreur de synchronisation. Vérifiez la connexion au backend.
              </div>
            )}
          </div>

          {/* Générer propositions */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-start gap-4 mb-4">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold text-slate-800">Générer les propositions</h3>
                <p className="text-sm text-slate-500 mt-0.5">
                  Lance le moteur de scoring pour tous les tickets ouverts
                </p>
              </div>
            </div>

            <button
              onClick={() => { setGenResult(null); generateMutation.mutate(); }}
              disabled={generateMutation.isPending}
              className="w-full py-2.5 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {generateMutation.isPending ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  Génération en cours...
                </>
              ) : (
                'Générer les propositions'
              )}
            </button>

            {genResult !== null && (
              <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-800">
                {genResult} proposition(s) générée(s) avec succès
              </div>
            )}
            {generateMutation.isError && (
              <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
                Erreur lors de la génération des propositions.
              </div>
            )}
          </div>

          {/* État des services */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h3 className="font-semibold text-slate-800 mb-4">État des services</h3>
            <div className="space-y-2">
              <ServiceStatus
                name="HaloPSA (Mock)"
                status={syncMutation.isPending ? 'loading' : syncMutation.isError ? 'error' : 'ok'}
              />
              <ServiceStatus
                name="Microsoft Outlook (Mock)"
                status="ok"
              />
              <ServiceStatus
                name="Moteur de planification"
                status={generateMutation.isPending ? 'loading' : generateMutation.isError ? 'error' : 'ok'}
              />
              <ServiceStatus
                name="Base de données SQLite"
                status="ok"
              />
            </div>
          </div>
        </div>

        {/* Logs en temps réel */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-slate-800">Logs système</h3>
              <p className="text-xs text-slate-400 mt-0.5">Rafraîchissement toutes les 5 secondes</p>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
              <span className="text-xs text-slate-500">En direct</span>
            </div>
          </div>

          <div className="overflow-y-auto max-h-96 divide-y divide-slate-50">
            {logsLoading ? (
              <div className="p-6 text-center">
                <div className="animate-spin w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full mx-auto"></div>
              </div>
            ) : logs.length === 0 ? (
              <div className="p-6 text-center text-slate-500 text-sm">Aucun log disponible</div>
            ) : (
              logs.map((log) => (
                <div
                  key={log.id}
                  className={`px-4 py-3 flex items-start gap-3 text-xs border-l-2 ${logLevelStyles[log.level] ?? ''}`}
                >
                  <span className="font-bold flex-shrink-0">{logLevelIcons[log.level]}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold">{serviceLabels[log.service] ?? log.service}</span>
                      <span className="opacity-60">{format(new Date(log.createdAt), 'HH:mm:ss', { locale: fr })}</span>
                    </div>
                    <p className="mt-0.5">{log.message}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
