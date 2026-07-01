import { useQuery } from '@tanstack/react-query';
import { logsApi } from '../services/api';

export function useLogs(params?: { level?: string; service?: string; limit?: number }, refetchInterval?: number) {
  return useQuery({
    queryKey: ['logs', params],
    queryFn: async () => {
      const res = await logsApi.getAll(params);
      return res.data.data ?? [];
    },
    refetchInterval: refetchInterval ?? false,
  });
}
