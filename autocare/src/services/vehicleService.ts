import { apiClient } from './apiClient';
import * as SecureStore from 'expo-secure-store';


export interface Vehicle {
  id: string;
  licensePlate: string;
  vin: string;
  year: number;
  currentKm: number;
  lastKmUpdatedAt: string;
  createdAt: string;
  model: null;
  parts: null;
}


export interface PartServiceHistory {
  id: string;
  serviceDate: string;
  kmAtService: number;
  technician: string;
  cost: number;
  notes: string;
  garage: {
    id: string;
    name: string;
    address: string;
    phone: string;
    openingHours: string;
    lat: number;
    lng: number;
  };
}

export interface Part {
  partId: number;
  partName: string;
  category: string;
  unit: string;
  description: string;
  oemIntervalKm: number;
  oemIntervalMonths: number;
  oemNotes: string;
  lastServiceKm: number;
  lastServiceDate: string;
  kmSinceLastService: number;
  isOverdue: boolean;
  serviceHistory: PartServiceHistory[];
}

export interface VehicleDetail {
  id: string;
  licensePlate: string;
  vin: string;
  year: number;
  currentKm: number;
  lastKmUpdatedAt: string;
  createdAt: string;
  model: {
    modelId: number;
    modelName: string;
    yearFrom: number;
    yearTo: number;
    manufacturerName: string;
    manufacturerCountry: string;
  };
  parts: Part[];
}

interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
  timestamp: string;
}

export const vehicleService = {
  
  getVehiclesByUserId: async (userId: string): Promise<Vehicle[]> => {
    const { data } = await apiClient.get<ApiResponse<Vehicle[]>>(
      `/api/v1/vehicles/${userId}`
    );
    return data.data;
  },

  
  getVehicleDetail: async (vehicleId: string): Promise<VehicleDetail> => {
    const { data } = await apiClient.get<ApiResponse<VehicleDetail>>(
      `/api/v1/vehicles/${vehicleId}/detail`
    );
    return data.data;
  },
};