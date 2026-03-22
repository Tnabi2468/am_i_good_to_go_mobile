import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { alertService } from '../services/alertService';

export const useAlerts = (vehicleId: string | undefined) =>
  useQuery({
    queryKey: ['alerts', vehicleId],
    queryFn: () => alertService.getAlerts(vehicleId!),
    enabled: !!vehicleId,
    staleTime: 30_000,
  });

export const useMarkAlertRead = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: alertService.markAsRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['alerts'] }),
  });
};
