import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';

import { vehicleService } from '../services/vehicleService';
import { useVehicleStore } from '../store/useVehicleStore';

export const useVehicles = () => {
  const setVehicles = useVehicleStore((s) => s.setVehicles);

  const query = useQuery({
    queryKey: ['vehicles'],
    // Thay getMyVehicles → đọc user_id rồi gọi getVehiclesByUserId
    queryFn: async () => {
      const userId = await SecureStore.getItemAsync('user_id');
      if (!userId) throw new Error('Chưa đăng nhập');
      return vehicleService.getVehiclesByUserId(userId);
    },
    staleTime: 60_000,
  });

  useEffect(() => {
    if (query.data) setVehicles(query.data);
  }, [query.data, setVehicles]);

  return query;
};

// Thay usePartsHealth → useVehicleDetail (gọi API 2 /detail)
export const useVehicleDetail = (vehicleId: string | undefined) =>
  useQuery({
    queryKey: ['vehicle-detail', vehicleId],
    queryFn: () => vehicleService.getVehicleDetail(vehicleId!),
    enabled: !!vehicleId,
    staleTime: 60_000,
  });