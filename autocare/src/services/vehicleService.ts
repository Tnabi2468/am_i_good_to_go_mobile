import { apiClient } from './apiClient';
import * as SecureStore from 'expo-secure-store';

// Map đúng với response API 1 (list xe)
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

// Map đúng với response API 2 (detail xe — có parts)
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
  // API 1: lấy danh sách xe theo userId
  getVehiclesByUserId: async (userId: string): Promise<Vehicle[]> => {
    const { data } = await apiClient.get<ApiResponse<Vehicle[]>>(
      `/api/v1/vehicles/${userId}`
    );
    return data.data;
  },

  // API 2: lấy chi tiết xe theo vehicleId
  getVehicleDetail: async (vehicleId: string): Promise<VehicleDetail> => {
    const { data } = await apiClient.get<ApiResponse<VehicleDetail>>(
      `/api/v1/vehicles/${vehicleId}/detail`
    );
    return data.data;
  },
};