import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '../services/api';

export function useDashboard() {
  return useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const res = await dashboardApi.getKpis();
      return res.data.data;
    },
    refetchInterval: 30000, // Rafraîchissement toutes les 30s
  });
}
