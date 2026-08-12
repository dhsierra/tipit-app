export type UserRole = 'tipper' | 'owner' | 'admin';
export type AuthProvider = 'email' | 'google' | 'apple' | 'x';
export type TipMode = 'per_person' | 'per_team';
export type VenueCategory = 'restaurant' | 'bar' | 'cafe' | 'parking' | 'hotel' | 'other';
export type PayoutMethodType = 'mercadopago' | 'bank' | 'card';

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  auth_provider: AuthProvider;
  location_enabled: boolean;
  notifications_enabled: boolean;
  neighborhood: string | null;
  latitude: number | null;
  longitude: number | null;
  onboarding_complete: boolean;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Tipee {
  id: number;
  venue_id: number;
  first_name: string;
  last_name: string;
  photo_url: string | null;
  payout_method_type: PayoutMethodType;
  payout_account: string;
  is_active: boolean;
  created_at: string;
}

export interface VenuePhoto {
  id: number;
  url: string;
  sort_order: number;
}

export interface Venue {
  id: number;
  owner_id: number;
  name: string;
  description: string | null;
  category: VenueCategory;
  logo_url: string | null;
  address: string;
  neighborhood: string | null;
  city: string | null;
  latitude: number;
  longitude: number;
  tip_mode: TipMode;
  payout_method_type: PayoutMethodType | null;
  payout_account: string | null;
  is_active: boolean;
  created_at: string;
  photos: VenuePhoto[];
  tipees: Tipee[];
  distance_km?: number | null;
  is_favorite?: boolean;
}

export interface Tip {
  id: number;
  tipper_id: number;
  venue_id: number;
  tipee_id: number | null;
  amount: number;
  currency: string;
  tip_mode: TipMode;
  status: string;
  message: string | null;
  created_at: string;
  venue_name?: string | null;
  tipee_name?: string | null;
  splits?: Array<{
    id: number;
    tipee_id: number;
    amount: number;
    payout_method_type: PayoutMethodType;
    payout_account: string;
  }>;
}

export interface ReportSummary {
  total_tips: number;
  tip_count: number;
  by_tipee: Array<{
    tipee_id: number;
    tipee_name: string;
    total_amount: number;
    tip_count: number;
  }>;
  by_hour: Array<{
    tipee_id: number;
    tipee_name: string;
    hour: number;
    total_amount: number;
    tip_count: number;
  }>;
}
