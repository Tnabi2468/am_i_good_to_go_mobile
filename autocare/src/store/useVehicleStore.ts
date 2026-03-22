import { create } from 'zustand';

import type { Vehicle } from '../services/vehicleService';

interface VehicleState {
  vehicles: Vehicle[];
  selectedVehicle: Vehicle | null;
  setVehicles: (v: Vehicle[]) => void;
  selectVehicle: (v: Vehicle) => void;
}

export const useVehicleStore = create<VehicleState>((set) => ({
  vehicles: [],
  selectedVehicle: null,
  setVehicles: (vehicles) => set({ vehicles, selectedVehicle: vehicles[0] ?? null }),
  selectVehicle: (vehicle) => set({ selectedVehicle: vehicle }),
}));
