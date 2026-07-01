import { useState } from 'react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useProposals, useAcceptProposal, useRefuseProposal, useModifyProposal } from '../hooks/useProposals';
import type { Proposal } from '../types';

function ScoreBar({ score }: { score: number }) {
  const pct = Math.min(100, Math.max(0, score));
  const color =
    pct >= 80 ? 'bg-green-500' : pct >= 60 ? 'bg-indigo-500' : pct >= 40 ? 'bg-orange-400' : 'bg-red-400';

  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-slate-100 rounded-full h-2">
        <div className={`h-2 rounded-full transition-all ${color}`} style={{ width: `${pct}%` }}></div>
      </div>
      <span className="text-sm font-semibold text-slate-700 w-10 text-right">{pct.toFixed(0)}</span>
    </div>
  );
}

function ScoreDetailRow({ label, value, max }: { label: string; value: number; max: number }) {
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="text-slate-600">{label}</span>
      <div className="flex items-center gap-2">
        <div className="w-24 bg-slate-100 rounded-full h-1.5">
          <div
            className="h-1.5 rounded-full bg-indigo-400"
            style={{ width: `${(value / max) * 100}%` }}
          ></div>
        </div>
        <span className="font-medium text-slate-700 w-12 text-right">{value}/{max}</span>
      </div>
    </div>
  );
}

interface ModifyModalProps {
  proposal: Proposal;
  onClose: () => void;
  onConfirm: (date: string, duration: number) => void;
  isLoading: boolean;
}

function ModifyModal({ proposal, onClose, onConfirm, isLoading }: ModifyModalProps) {
  const defaultDate = format(new Date(proposal.proposedDate), "yyyy-MM-dd'T'HH:mm");
  const [date, setDate] = useState(defaultDate);
  const [duration, setDuration] = useState(proposal.proposedDurationMin);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-1">Modifier la proposition</h3>
        <p className="text-sm text-slate-500 mb-5">
          {proposal.ticket?.titre}
        </p>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Nouvelle date et heure
            </label>
            <input
              type="datetime-local"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Durée (minutes)
            </label>
            <input
              type="number"
              value={duration}
              onChange={(e) => setDuration(parseInt(e.target.value))}
              min={30}
              max={480}
              step={30}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
            />
            <p className="text-xs text-slate-400 mt-1">Entre 30 et 480 minutes</p>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            disabled={isLoading}
            className="flex-1 px-4 py-2 border border-slate-200 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors"
          >
            Annuler
          </button>
          <button
            onClick={() => onConfirm(new Date(date).toISOString(), duration)}
            disabled={isLoading || !date || duration < 30}
            className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50"
          >
            {isLoading ? 'Enregistrement...' : 'Confirmer'}
          </button>
        </div>
      </div>
    </div>
  );
}

function ProposalCard({ proposal }: { proposal: Proposal }) {
  const [expanded, setExpanded] = useState(false);
  const [showModifyModal, setShowModifyModal] = useState(false);

  const acceptMutation = useAcceptProposal();
  const refuseMutation = useRefuseProposal();
  const modifyMutation = useModifyProposal();

  const handleAccept = () => {
    if (confirm('Confirmer l\'acceptation de cette proposition ?')) {
      acceptMutation.mutate(proposal.id);
    }
  };

  const handleRefuse = () => {
    refuseMutation.mutate({ id: proposal.id });
  };

  const handleModify = (date: string, duration: number) => {
    modifyMutation.mutate(
      { id: proposal.id, proposedDate: date, proposedDurationMin: duration },
      { onSuccess: () => setShowModifyModal(false) }
    );
  };

  const isLoading =
    acceptMutation.isPending || refuseMutation.isPending || modifyMutation.isPending;

  return (
    <>
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 mb-4">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-800 truncate">
                {proposal.ticket?.titre ?? 'Ticket inconnu'}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">{proposal.ticket?.client}</p>
              <div className="flex items-center gap-2 mt-1.5">
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  proposal.ticket?.priorite === 'urgent'
                    ? 'bg-red-100 text-red-700'
                    : proposal.ticket?.priorite === 'normal'
                    ? 'bg-orange-100 text-orange-700'
                    : 'bg-green-100 text-green-700'
                }`}>
                  {proposal.ticket?.priorite}
                </span>
                <span className="text-xs text-slate-400">{proposal.ticket?.typeTicket}</span>
              </div>
            </div>
            <div className="text-right flex-shrink-0">
              <p className="text-xs text-slate-500">Technicien proposé</p>
              <p className="text-sm font-semibold text-slate-800">{proposal.technician?.nom}</p>
            </div>
          </div>

          {/* Date et durée */}
          <div className="flex items-center gap-4 mb-4 p-3 bg-slate-50 rounded-lg">
            <div>
              <p className="text-xs text-slate-500">Date proposée</p>
              <p className="text-sm font-medium text-slate-800">
                {format(new Date(proposal.proposedDate), 'EEEE dd MMMM yyyy', { locale: fr })}
              </p>
              <p className="text-sm text-slate-600">
                {format(new Date(proposal.proposedDate), 'HH:mm')}
              </p>
            </div>
            <div className="w-px h-10 bg-slate-200"></div>
            <div>
              <p className="text-xs text-slate-500">Durée</p>
              <p className="text-sm font-medium text-slate-800">
                {Math.floor(proposal.proposedDurationMin / 60)}h
                {proposal.proposedDurationMin % 60 > 0 ? `${proposal.proposedDurationMin % 60}min` : ''}
              </p>
            </div>
          </div>

          {/* Score */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-1.5">
              <p className="text-xs font-medium text-slate-600">Score de compatibilité</p>
              <button
                onClick={() => setExpanded(!expanded)}
                className="text-xs text-indigo-600 hover:text-indigo-800"
              >
                {expanded ? 'Masquer détails' : 'Voir détails'}
              </button>
            </div>
            <ScoreBar score={proposal.score} />
          </div>

          {/* Score detail */}
          {expanded && (
            <div className="mb-4 p-3 bg-slate-50 rounded-lg space-y-2">
              <ScoreDetailRow label="Priorité ticket" value={proposal.scoreDetail.prioriteScore} max={30} />
              <ScoreDetailRow label="Urgence SLA" value={proposal.scoreDetail.slaScore} max={25} />
              <ScoreDetailRow label="Disponibilité" value={proposal.scoreDetail.chargeScore} max={20} />
              <ScoreDetailRow label="Spécialisation" value={proposal.scoreDetail.specialisationScore} max={15} />
              <ScoreDetailRow label="Historique client" value={proposal.scoreDetail.historiqueScore} max={10} />
              <div className="pt-2 border-t border-slate-200">
                <p className="text-xs text-slate-500 italic">{proposal.scoreDetail.raison}</p>
              </div>
            </div>
          )}

          {/* Actions */}
          {proposal.statut === 'en_attente' && (
            <div className="flex gap-2">
              <button
                onClick={handleAccept}
                disabled={isLoading}
                className="flex-1 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
              >
                {acceptMutation.isPending ? '...' : 'Accepter'}
              </button>
              <button
                onClick={() => setShowModifyModal(true)}
                disabled={isLoading}
                className="flex-1 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50"
              >
                Modifier
              </button>
              <button
                onClick={handleRefuse}
                disabled={isLoading}
                className="flex-1 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {refuseMutation.isPending ? '...' : 'Refuser'}
              </button>
            </div>
          )}

          {proposal.statut !== 'en_attente' && (
            <div className={`text-center py-2 rounded-lg text-sm font-medium ${
              proposal.statut === 'acceptee' || proposal.statut === 'modifiee'
                ? 'bg-green-50 text-green-700'
                : 'bg-red-50 text-red-700'
            }`}>
              {proposal.statut === 'acceptee' ? 'Acceptée' : proposal.statut === 'modifiee' ? 'Modifiée' : 'Refusée'}
              {proposal.validatedAt && (
                <span className="text-xs ml-2 opacity-70">
                  {format(new Date(proposal.validatedAt), 'dd/MM HH:mm')}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {showModifyModal && (
        <ModifyModal
          proposal={proposal}
          onClose={() => setShowModifyModal(false)}
          onConfirm={handleModify}
          isLoading={modifyMutation.isPending}
        />
      )}
    </>
  );
}

export default function Proposals() {
  const [filter, setFilter] = useState<'all' | 'en_attente' | 'acceptee' | 'refusee'>('en_attente');

  const { data: proposals = [], isLoading } = useProposals({
    statut: filter === 'all' ? undefined : filter,
  });

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Propositions de planification</h1>
        <p className="text-slate-500 text-sm mt-1">
          {proposals.length} proposition(s) {filter === 'en_attente' ? 'en attente de validation' : ''}
        </p>
      </div>

      {/* Filtres statut */}
      <div className="flex gap-2">
        {[
          { value: 'en_attente', label: 'En attente' },
          { value: 'acceptee', label: 'Acceptées' },
          { value: 'refusee', label: 'Refusées' },
          { value: 'all', label: 'Toutes' },
        ].map(({ value, label }) => (
          <button
            key={value}
            onClick={() => setFilter(value as typeof filter)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === value
                ? 'bg-indigo-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="animate-spin w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full mx-auto"></div>
          <p className="text-slate-500 text-sm mt-3">Chargement...</p>
        </div>
      ) : proposals.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <svg className="w-12 h-12 text-slate-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-slate-500 font-medium">Aucune proposition {filter === 'en_attente' ? 'en attente' : ''}</p>
          <p className="text-slate-400 text-sm mt-1">
            Utilisez la page Administration pour générer des propositions.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {proposals.map((proposal) => (
            <ProposalCard key={proposal.id} proposal={proposal} />
          ))}
        </div>
      )}
    </div>
  );
}
