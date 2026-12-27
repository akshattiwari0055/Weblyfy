export type OrganisationType = "hotel" | "independent_restaurant";

export type OrganisationStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "suspended";

export type OrganisationRole =
  | "hotel_owner"
  | "restaurant_owner"
  | "restaurant_manager"
  | "kitchen_staff"
  | "waiter"
  | "cashier"
  | "customer";

export type PlatformRole = "platform_super_admin" | OrganisationRole;

export type MembershipStatus = "active" | "invited" | "suspended";

export type OutletStatus = "active" | "inactive" | "setup";

export type AccountStatus = "active" | "suspended";

export type ApplicationStatus =
  | "pending"
  | "under_review"
  | "approved"
  | "rejected";

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  phone: string | null;
  account_status?: AccountStatus;
  created_at: string;
  updated_at: string;
}

export interface OrganisationApplication {
  id: string;
  organisation_id: string | null;
  applicant_user_id: string | null;
  business_name: string;
  applicant_name: string;
  email: string;
  phone: string | null;
  business_type: OrganisationType;
  outlet_count: number;
  submitted_details: Record<string, unknown>;
  status: ApplicationStatus;
  internal_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PlatformActivityLog {
  id: string;
  actor_id: string | null;
  actor_email: string;
  action: string;
  target_type: string;
  target_id: string | null;
  target_label: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export type OnboardingApplicationStatus =
  | "draft"
  | "submitted"
  | "under_review"
  | "more_info_required"
  | "approved"
  | "rejected";

export type RestaurantBusinessType =
  | "independent_restaurant"
  | "hotel"
  | "cafe"
  | "cloud_kitchen"
  | "restaurant_chain"
  | "bar_lounge"
  | "other";

export interface RestaurantApplication {
  id: string;
  applicant_user_id: string;
  organisation_id: string | null;
  status: OnboardingApplicationStatus;
  legal_business_name: string;
  display_name: string;
  business_type: RestaurantBusinessType;
  business_email: string;
  business_phone: string;
  website: string | null;
  year_established: number | null;
  business_description: string | null;
  owner_full_name: string;
  owner_email: string;
  owner_phone: string;
  owner_designation: string;
  preferred_contact_method: string;
  country: string;
  state: string;
  city: string;
  full_address: string;
  postal_code: string;
  outlet_count: number;
  terms_accepted: boolean;
  privacy_accepted: boolean;
  submitted_at: string | null;
  review_notes: string | null;
  info_request_message: string | null;
  rejection_reason: string | null;
  applicant_response: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface RestaurantApplicationOutlet {
  id: string;
  application_id: string;
  outlet_name: string;
  outlet_type: string;
  phone: string | null;
  address: string;
  city: string;
  opening_hours: string | null;
  table_count: number | null;
  created_at: string;
}

export interface RestaurantApplicationDocument {
  id: string;
  application_id: string;
  uploaded_by: string;
  document_type: string;
  file_name: string;
  storage_path: string;
  mime_type: string;
  file_size_bytes: number;
  is_required: boolean;
  created_at: string;
}

export interface ApplicationReviewHistoryItem {
  id: string;
  application_id: string;
  actor_id: string | null;
  actor_role: string;
  from_status: OnboardingApplicationStatus | null;
  to_status: OnboardingApplicationStatus;
  note: string | null;
  created_at: string;
}

export interface PlatformNotification {
  id: string;
  user_id: string;
  event_type: string;
  title: string;
  message: string;
  action_url: string | null;
  is_read: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface PlatformSettings {
  id: number;
  platform_name: string;
  tagline: string;
  support_email: string;
  default_currency: string;
  default_timezone: string;
  allow_public_registration: boolean;
  require_application_approval: boolean;
  maintenance_mode: boolean;
  updated_by: string | null;
  updated_at: string;
}

export interface Organisation {
  id: string;
  name: string;
  slug: string;
  organisation_type: OrganisationType;
  status: OrganisationStatus;
  business_mode?: "lite" | "pro";
  business_type?: string;
  interaction_mode?: "ordering" | "booking" | "both" | "enquiry";
  enabled_modules?: Record<string, boolean>;
  logo_url: string | null;
  legal_name?: string | null;
  description?: string | null;
  category?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  year_established?: number | null;
  country?: string | null;
  state?: string | null;
  city?: string | null;
  full_address?: string | null;
  postal_code?: string | null;
  gst_number?: string | null;
  fssai_number?: string | null;
  registration_number?: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrganisationBranding {
  id: string;
  organisation_id: string;
  logo_url: string | null;
  cover_image_url: string | null;
  primary_color: string;
  secondary_color: string;
  instagram_url: string | null;
  facebook_url: string | null;
  twitter_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Membership {
  id: string;
  user_id: string;
  organisation_id: string;
  role: OrganisationRole;
  status: MembershipStatus;
  created_at: string;
  updated_at: string;
}

export interface MembershipWithOrganisation extends Membership {
  organisation: Organisation;
}

export interface RestaurantOutlet {
  id: string;
  organisation_id: string;
  name: string;
  slug: string;
  outlet_type?: string;
  description?: string | null;
  email?: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  postal_code?: string | null;
  timezone: string;
  phone: string | null;
  opening_hours_summary?: string | null;
  table_count?: number | null;
  logo_url?: string | null;
  cover_image_url?: string | null;
  accent_color?: string | null;
  status: OutletStatus;
  created_at: string;
  updated_at: string;
}

export interface OutletTimeSlot {
  open: string;
  close: string;
}

export interface OutletBusinessHour {
  id: string;
  outlet_id: string;
  day_of_week: number;
  is_open: boolean;
  slots: OutletTimeSlot[];
  created_at: string;
  updated_at: string;
}

export interface OutletSettings {
  id: string;
  outlet_id: string;
  default_currency: string;
  timezone: string;
  language: string;
  tax_percentage: number;
  tax_label: string;
  service_charge_enabled: boolean;
  service_charge_percentage: number;
  special_closed_dates: string[];
  created_at: string;
  updated_at: string;
}

export interface PlatformAdmin {
  id: string;
  user_id: string;
  created_at: string;
}
