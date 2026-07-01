import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { proposalsApi } from '../services/api';

export function useProposals(filters?: { statut?: string; ticketId?: string }) {
  return useQuery({
    queryKey: ['proposals', filters],
    queryFn: async () => {
      const res = await proposalsApi.getAll(filters);
      return res.data.data ?? [];
    },
  });
}

export function useGenerateProposals() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ticketId?: string) => proposalsApi.generate(ticketId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['proposals'] });
      void queryClient.invalidateQueries({ queryKey: ['tickets'] });
      void queryClient.invalidateQueries({ queryKey: ['logs'] });
    },
  });
}

export function useAcceptProposal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => proposalsApi.accept(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['proposals'] });
      void queryClient.invalidateQueries({ queryKey: ['tickets'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['logs'] });
    },
  });
}

export function useRefuseProposal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, raison }: { id: string; raison?: string }) =>
      proposalsApi.refuse(id, raison),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['proposals'] });
    },
  });
}

export function useModifyProposal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      proposedDate,
      proposedDurationMin,
    }: {
      id: string;
      proposedDate: string;
      proposedDurationMin: number;
    }) => proposalsApi.modify(id, proposedDate, proposedDurationMin),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['proposals'] });
      void queryClient.invalidateQueries({ queryKey: ['tickets'] });
    },
  });
}
