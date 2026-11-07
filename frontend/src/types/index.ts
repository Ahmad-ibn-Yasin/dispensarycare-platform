export type UserRole = 'SUPERADMIN' | 'PHARMACY_OWNER' | 'PHARMACY_EMPLOYEE' | 'CUSTOMER';
export type PharmacyStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface EmployeePermissions {
  can_manage_inventory: boolean;
  can_process_sales: boolean;
  can_view_reports: boolean;
  can_manage_orders: boolean;
}

export interface PharmacySummary {
  id: number;
  name: string;
  license_number: string;
  verification_status: PharmacyStatus;
  is_verified: boolean;
  city: string;
  address: string;
  phone_number: string;
  opening_time?: string;
  closing_time?: string;
}

export interface PharmacyDetail extends PharmacySummary {
  license_document?: string | null;
  license_document_url?: string | null;
  rejection_reason?: string | null;
  email?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  is_active: boolean;
  verified_at?: string | null;
  verified_by_username?: string | null;
  owner_username?: string;
  owner_email?: string;
  created_at: string;
  updated_at: string;
}

export interface PharmacyEmployee {
  id: number;
  username: string;
  email: string;
  first_name?: string;
  last_name?: string;
  phone_number?: string;
  can_manage_inventory: boolean;
  can_process_sales: boolean;
  can_view_reports: boolean;
  can_manage_orders: boolean;
  is_active: boolean;
  created_at: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  first_name?: string;
  last_name?: string;
  role: UserRole;
  phone_number?: string;
  address?: string;
  city?: string;
  latitude?: number | null;
  longitude?: number | null;
  profile_picture?: string | null;
  created_at?: string;
  pharmacy?: PharmacySummary | null;
  permissions?: EmployeePermissions;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface HealthCheckResponse {
  status: string;
  service: string;
  version: string;
  database: string;
  database_engine: string;
  tagline: string;
}
