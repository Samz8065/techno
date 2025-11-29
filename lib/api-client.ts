/* eslint-disable @typescript-eslint/no-explicit-any */
import axios, { AxiosError, AxiosInstance, AxiosResponse } from 'axios';
import { useAuth } from '@clerk/nextjs';

// Create axios instance
const apiClient: AxiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  async (config) => {
    // Get token from Clerk
    if (typeof window !== 'undefined') {
      try {
        // This will be set by the useApi hook
        const token = (config as any).__token;
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      } catch (error) {
        console.error('Error getting auth token:', error);
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  (error: AxiosError) => {
    if (error.response) {
      // Server responded with error
      const message = (error.response.data as any)?.error || 'An error occurred';
      
      switch (error.response.status) {
        case 401:
          console.error('Unauthorized - redirecting to login');
          if (typeof window !== 'undefined') {
            window.location.href = '/sign-in';
          }
          break;
        case 403:
          console.error('Forbidden:', message);
          break;
        case 404:
          console.error('Not found:', message);
          break;
        case 500:
          console.error('Server error:', message);
          break;
        default:
          console.error('API Error:', message);
      }
    } else if (error.request) {
      console.error('Network error - no response received');
    } else {
      console.error('Error setting up request:', error.message);
    }
    
    return Promise.reject(error);
  }
);

export default apiClient;

// Helper hook to use API with automatic token injection
export function useApi() {
  const { getToken } = useAuth();

  const request = async <T = any>(
    method: 'get' | 'post' | 'patch' | 'delete',
    url: string,
    data?: any
  ): Promise<T> => {
    const token = await getToken();
    const config = {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    };


    let response;
    switch (method) {
      case 'get':
        response = await apiClient.get(url, config);
        break;
      case 'post':
        response = await apiClient.post(url, data, config);
        break;
      case 'patch':
        response = await apiClient.patch(url, data, config);
        break;
      case 'delete':
        response = await apiClient.delete(url, config);
        break;
    }

    return response.data.data;
  };

  return {
    get: <T = any>(url: string) => request<T>('get', url),
    post: <T = any>(url: string, data?: any) => request<T>('post', url, data),
    patch: <T = any>(url: string, data?: any) => request<T>('patch', url, data),
    delete: <T = any>(url: string) => request<T>('delete', url),
  };
}