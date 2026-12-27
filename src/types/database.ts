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
  logo_url: string | null;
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
  address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  timezone: string;
  phone: string | null;
  status: OutletStatus;
  created_at: string;
  updated_at: string;
}

export interface PlatformAdmin {
  id: string;
  user_id: string;
  created_at: string;
}
