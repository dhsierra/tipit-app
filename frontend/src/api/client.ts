import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import type {
  AuthResponse,
  ReportSummary,
  Tip,
  User,
  Venue,
} from '../types';

const HOST =
  Platform.OS === 'android' ? '10.0.2.2' : Platform.OS === 'web' ? 'localhost' : 'localhost';

export const API_BASE = process.env.EXPO_PUBLIC_API_URL ?? `http://${HOST}:8000/api/v1`;

const TOKEN_KEY = 'tipit_token';

export async function getToken(): Promise<string | null> {
  return AsyncStorage.getItem(TOKEN_KEY);
}

export async function setToken(token: string | null): Promise<void> {
  if (token) {
    await AsyncStorage.setItem(TOKEN_KEY, token);
  } else {
    await AsyncStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    let detail = 'Request failed';
    try {
      const body = await res.json();
      detail = body.detail || detail;
    } catch {
      // ignore
    }
    throw new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return res.json();
}

export const api = {
  register: (body: {
    email: string;
    password: string;
    full_name: string;
    role: 'tipper' | 'owner';
  }) =>
    request<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(body) }),

  login: (email: string, password: string) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  sso: (body: {
    email: string;
    full_name: string;
    role: 'tipper' | 'owner';
    auth_provider: 'google' | 'apple' | 'x';
  }) => request<AuthResponse>('/auth/sso', { method: 'POST', body: JSON.stringify(body) }),

  me: () => request<User>('/auth/me'),

  updateOnboarding: (body: Partial<User>) =>
    request<User>('/auth/me/onboarding', { method: 'PATCH', body: JSON.stringify(body) }),

  listVenues: (params?: {
    category?: string;
    neighborhood?: string;
    nearby?: boolean;
    favorites_only?: boolean;
  }) => {
    const q = new URLSearchParams();
    if (params?.category) q.set('category', params.category);
    if (params?.neighborhood) q.set('neighborhood', params.neighborhood);
    if (params?.nearby) q.set('nearby', 'true');
    if (params?.favorites_only) q.set('favorites_only', 'true');
    const qs = q.toString();
    return request<Venue[]>(`/venues${qs ? `?${qs}` : ''}`);
  },

  getVenue: (id: number) => request<Venue>(`/venues/${id}`),

  myVenues: () => request<Venue[]>('/venues/owner/mine'),

  createVenue: (body: Record<string, unknown>) =>
    request<Venue>('/venues', { method: 'POST', body: JSON.stringify(body) }),

  addFavorite: (venueId: number) =>
    request<Venue>(`/venues/${venueId}/favorites`, { method: 'POST' }),

  removeFavorite: (venueId: number) =>
    request<void>(`/venues/${venueId}/favorites`, { method: 'DELETE' }),

  addTipee: (venueId: number, body: Record<string, unknown>) =>
    request(`/venues/${venueId}/tipees`, { method: 'POST', body: JSON.stringify(body) }),

  addPaymentMethod: (body: Record<string, unknown>) =>
    request('/payments/methods', { method: 'POST', body: JSON.stringify(body) }),

  createTip: (body: {
    venue_id: number;
    tipee_id?: number | null;
    amount: number;
    currency?: string;
    message?: string;
  }) => request<Tip>('/tips', { method: 'POST', body: JSON.stringify(body) }),

  tipHistory: () => request<Tip[]>('/tips/history'),

  venueTipHistory: (venueId: number) => request<Tip[]>(`/tips/venue/${venueId}/history`),

  venueReports: (venueId: number, dateFrom: string, dateTo: string) =>
    request<ReportSummary>(
      `/tips/venue/${venueId}/reports?date_from=${encodeURIComponent(dateFrom)}&date_to=${encodeURIComponent(dateTo)}`,
    ),
};
