export type UserRole =
  | 'SUPERADMIN'
  | 'PHARMACY_OWNER'
  | 'PHARMACY_EMPLOYEE'
  | 'CUSTOMER';

export type AccountStatus =
  | 'ACTIVE'
  | 'DEACTIVATED'
  | 'PASSWORD_CHANGE_REQUIRED'
  | 'DELETED';

export interface StaffPermissions {
  can_manage_inventory: boolean;
  can_process_sales: boolean;
  can_view_reports: boolean;
  can_manage_orders: boolean;
  can_confirm_phone_orders: boolean;
}

export interface PharmacySummary {
  id: number;
  name: string;
  license_number: string;
  verification_status: 'PENDING' | 'APPROVED' | 'REJECTED' | string;
  is_verified: boolean;
  is_suspended: boolean;
  city: string;
  area?: string;
  address: string;
  phone_number: string;
  opening_time: string;
  closing_time: string;
}

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name?: string;
  role: UserRole;
  employee_role?: string | null;
  role_name?: string | null;
  phone_number?: string | null;
  city?: string | null;
  area?: string | null;
  address?: string | null;
  is_email_verified: boolean;
  is_suspended?: boolean;
  account_status?: AccountStatus;
  can_change_password?: boolean;
  must_change_password?: boolean;
  pharmacy?: PharmacySummary | null;
  permissions?: StaffPermissions;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface LoginResponse {
  access: string;
  refresh: string;
  user: UserProfile;
}

export interface CustomerRegisterPayload {
  full_name: string;
  email: string;
  phone_number: string;
  city: string;
  area?: string;
  password: string;
  password_confirm: string;
}

export interface RegisterCustomerResponse {
  message: string;
  email: string;
  requires_otp: boolean;
  email_sent: boolean;
  user_id?: number;
}

export interface VerifyOTPResponse {
  message: string;
  verified: boolean;
  tokens?: AuthTokens | null;
  user?: UserProfile | null;
}
