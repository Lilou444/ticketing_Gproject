import { useQuery } from '@tanstack/react-query';
import { techniciansApi } from '../services/api';

export function useTechnicians() {
  return useQuery({
    queryKey: ['technicians'],
    queryFn: async () => {
      const res = await techniciansApi.getAll();
      return res.data.data ?? [];
    },
  });
}

export function useTechnician(id: string) {
  return useQuery({
    queryKey: ['technician', id],
    queryFn: async () => {
      const res = await techniciansApi.getById(id);
      return res.data.data;
    },
    enabled: !!id,
  });
}
