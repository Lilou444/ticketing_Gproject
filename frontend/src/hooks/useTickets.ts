import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ticketsApi } from '../services/api';

export function useTickets(filters?: { statut?: string; priorite?: string; technicianId?: string; typeTicket?: string }) {
  return useQuery({
    queryKey: ['tickets', filters],
    queryFn: async () => {
      const res = await ticketsApi.getAll(filters);
      return res.data.data ?? [];
    },
  });
}

export function useTicket(id: string) {
  return useQuery({
    queryKey: ['ticket', id],
    queryFn: async () => {
      const res = await ticketsApi.getById(id);
      return res.data.data;
    },
    enabled: !!id,
  });
}

export function useUpdateTicketStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, statut, note }: { id: string; statut: string; note?: string }) =>
      ticketsApi.updateStatus(id, statut, note),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tickets'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
