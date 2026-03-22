import { apiClient } from './apiClient';
import * as SecureStore from 'expo-secure-store';

export interface LoginRequest {
  phone: string;
  password: string;
}

interface LoginData {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  userId: string;
  username: string;
  email: string;
  role: string;
  issuedAt: string;
}

interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
  timestamp: string;
}

export interface LoginResponse {
  accessToken: string;
  userId: string;
  username: string;
  email: string;
  role: string;
}

export const authService = {
  login: async (payload: LoginRequest): Promise<LoginResponse> => {
    const { data } = await apiClient.post<ApiResponse<LoginData>>(
      '/api/v1/auth/sign-in',
      payload
    );

    const loginData = data.data;

    await SecureStore.setItemAsync('access_token', loginData.accessToken);
    await SecureStore.setItemAsync('user_id', loginData.userId);

    return {
      accessToken: loginData.accessToken,
      userId:      loginData.userId,
      username:    loginData.username,
      email:       loginData.email,
      role:        loginData.role,
    };
  },

  logout: async () => {
    await SecureStore.deleteItemAsync('access_token');
    await SecureStore.deleteItemAsync('user_id');
  },

  getMe: async () => {
    const userId = await SecureStore.getItemAsync('user_id');
    if (!userId) throw new Error('user_id not found in storage');

    const { data } = await apiClient.get<ApiResponse<any>>(
      `/api/users/${userId}/detail`
    );
    return data.data;
  },
};