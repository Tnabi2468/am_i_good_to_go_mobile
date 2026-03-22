import { apiClient } from './apiClient';

export interface AlertGarage {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  phone: string;
}

export interface Alert {
  id: string;
  vehicleId: string;
  alertType: 'INFO' | 'WARNING' | 'CRITICAL';
  triggerReason: string;
  isRead: boolean;
  triggeredAt: string;
  part: {
    id: number;
    name: string;
    category: string;
  };
  recommendedGarage: AlertGarage | null;
}

type SpringPage<T> = { content: T[] } & Record<string, unknown>;

export const alertService = {
  getAlerts: async (vehicleId: string): Promise<Alert[]> => {
    const { data } = await apiClient.get<Alert[] | SpringPage<Alert>>('/api/v1/alerts', {
      params: { vehicleId },
    });
    return Array.isArray(data) ? data : data.content;
  },

  markAsRead: async (alertId: string): Promise<void> => {
    await apiClient.patch(`/api/v1/alerts/${alertId}/read`);
  },
};
