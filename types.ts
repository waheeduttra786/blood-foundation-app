export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export type DonorStatus = 'pending' | 'approved' | 'rejected';
export type RequestStatus = 'pending' | 'approved' | 'rejected' | 'fulfilled' | 'closed';
export type Urgency = 'Normal' | 'Urgent' | 'Emergency';
export const CASE_TYPES = [
  'Accident',
  'Delivery / Pregnancy case',
  'Surgery / Operation',
  'Thalassemia',
  'Dialysis / Kidney patient',
  'Cancer / Chemotherapy',
  'Dengue / Low platelets',
  'Other',
] as const;
export type CaseType = (typeof CASE_TYPES)[number];

export interface Donor {
  id: string;
  full_name: string;
  phone: string;
  blood_group: string;
  city: string;
  area: string;
  last_donation_date: string | null;
  status: DonorStatus;
  created_at: string;
}

export interface PublicDonor {
  id: string;
  first_name: string;
  blood_group: string;
  city: string;
  area: string;
  last_donation_date: string | null;
}

export interface BloodRequest {
  id: string;
  patient_name: string;
  blood_group: string;
  units: number;
  hospital: string;
  city: string;
  contact_name: string;
  contact_phone: string;
  urgency: Urgency;
  case_type: CaseType;
  case_other: string | null;
  note: string | null;
  status: RequestStatus;
  report_path: string | null;
  relative_report_path: string | null;
  blood_group_verified: boolean;
  created_at: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  phone: string | null;
  photo_url: string | null;
  sort_order: number;
  created_at: string;
}

export interface Settings {
  id: number;
  foundation_name: string;
  logo_url: string | null;
  updated_at: string;
}

export interface Donation {
  id: string;
  donor_id: string | null;
  donor_name: string;
  blood_group: string;
  donation_date: string;
  hospital: string;
  patient_name: string | null;
  units: number;
  note: string | null;
  request_id: string | null;
  recorded_by: string | null;
  recorded_by_email: string | null;
  created_at: string;
}
