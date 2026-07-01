import axios from 'axios';
import type {
  ApiResponse,
  Ticket,
  Technician,
  Proposal,
  Log,
  DashboardData,
} from '../types';

const api = axios.create({
  baseURL: 'http://localhost:3001/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Intercepteur pour ajouter le rôle utilisateur
api.interceptors.request.use((config) => {
  const userStr = localStorage.getItem('plannipsa_user');
  if (userStr) {
    try {
      const user = JSON.parse(userStr) as { role: string; id: string };
      config.headers['x-user-role'] = user.role;
      config.headers['x-user-id'] = user.id;
    } catch {
      // ignore
    }
  }
  return config;
});

// Tickets
export const ticketsApi = {
  getAll: (params?: { statut?: string; priorite?: string; technicianId?: string; typeTicket?: string }) =>
    api.get<ApiResponse<Ticket[]>>('/tickets', { params }),

  getById: (id: string) =>
    api.get<ApiResponse<Ticket>>(`/tickets/${id}`),

  updateStatus: (id: string, statut: string, note?: string) =>
    api.patch<ApiResponse<Ticket>>(`/tickets/${id}/status`, { statut, note }),
};

// Techniciens
export const techniciansApi = {
  getAll: () =>
    api.get<ApiResponse<Technician[]>>('/technicians'),

  getById: (id: string) =>
    api.get<ApiResponse<Technician>>(`/technicians/${id}`),
};

// Propositions
export const proposalsApi = {
  getAll: (params?: { statut?: string; ticketId?: string }) =>
    api.get<ApiResponse<Proposal[]>>('/proposals', { params }),

  generate: (ticketId?: string) =>
    api.post<ApiResponse<{ propositionsGenerees: number }>>('/proposals/generate', { ticketId }),

  accept: (id: string) =>
    api.post<ApiResponse<null>>(`/proposals/${id}/accept`),

  refuse: (id: string, raison?: string) =>
    api.post<ApiResponse<null>>(`/proposals/${id}/refuse`, { raison }),

  modify: (id: string, proposedDate: string, proposedDurationMin: number) =>
    api.patch<ApiResponse<Proposal>>(`/proposals/${id}/modify`, { proposedDate, proposedDurationMin }),
};

// Synchronisation
export const syncApi = {
  syncHalo: () =>
    api.post<ApiResponse<{ imported: number; updated: number; errors: number }>>('/sync/halo'),
};

// Dashboard
export const dashboardApi = {
  getKpis: () =>
    api.get<ApiResponse<DashboardData>>('/dashboard/kpis'),
};

// Logs
export const logsApi = {
  getAll: (params?: { level?: string; service?: string; limit?: number }) =>
    api.get<ApiResponse<Log[]>>('/logs', { params }),
};

export default api;
