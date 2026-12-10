// Types for Afya_Kakuma EMR/HMS
// Shared types used across the monorepo

// User roles
export type UserRole =
  | 'CHW'
  | 'TriageNurse'
  | 'Clinician'
  | 'Pharmacist'
  | 'LabTechnician'
  | 'Nutritionist'
  | 'MHPSCounselor'
  | 'HMISClerk'
  | 'WardNurse'
  | 'SupplyChainOfficer'
  | 'CampHealthCoordinator'
  | 'Admin';

// Patient status
export type PatientStatus = 'Active' | 'Inactive' | 'Deceased';

// Encounter types
export type EncounterType =
  | 'Triage'
  | 'Consultation'
  | 'FollowUp'
  | 'Delivery'
  | 'ANC'
  | 'Immunization'
  | 'NutritionFollowUp'
  | 'LabResult'
  | 'Referral'
  | 'Discharge';

// Triage colors
export type TriageColor = 'Red' | 'Yellow' | 'Green';

// MUAC colors
export type MuhcColor = 'Red' | 'Yellow' | 'Green';

// Drug allergy status
export type DrugAllergyStatus =
  | 'NO_KNOWN_ALLERGIES'
  | 'PENICILLIN'
  | 'AMOXICILLIN'
  | 'ASPIRIN'
  | 'CODEINE'
  | 'IV_CONTRAST'
  | 'OTHER';

// Drug interaction severity
export type DrugInteractionSeverity = 'MINOR' | 'MODERATE' | 'MAJOR';

// KEML status
export type KEMLStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'DISCONTINUED';

// MUAC thresholds
export const MUAC_THRESHOLDS = {
  RED: 115,     // < 115mm -> Severe Acute Malnutrition
  YELLOW: 125,  // 115-124mm -> Moderate Acute Malnutrition
  GREEN: 125,   // >= 125mm -> Normal
};

// ETAT triage colors
export const ETAT_COLORS = {
  RED: 'Immediate',
  YELLOW: 'Delayed',
  GREEN: 'Minor',
};

// ICD-11 search local terms mapping (sample)
export const ICD11_LOCAL_TERMS = {
  malaria: ['malaria', 'homa', 'malaria fever'],
  diarrhea: ['diarrhea', 'gastroenteritis', 'cholera-like', 'bloody diarrhea'],
  pneumonia: ['pneumonia', 'chest infection', 'breathing difficulty'],
  typhoid: ['typhoid', 'enteric fever'],
  hiv: ['HIV', 'AIDS', 'ART'],
  tuberculosis: ['TB', 'tuberculosis'],
  diabetes: ['diabetes', 'sugar'],
  hypertension: ['hypertension', 'high blood pressure'],
};

// Billing statuses
export type BillingStatus = 'Waived' | 'NGO-Covered' | 'TokenPaid' | 'Outstanding';

// Referral statuses
export type ReferralStatus = 'Pending' | 'Received' | 'Treated' | 'Returned' | 'Rejected';

// Common UI constants
export const UI_CONSTANTS = {
  tokenFeeAmount: 50, // Default token fee in KES
  maxOfflineHours: 48,
  muacRedThreshold: 115,
  muacYellowThreshold: 125,
  patientSearchDebounce: 300, // ms
  formValidationDelay: 500, // ms
};

// Age groups
export const AGE_GROUPS = {
  NEWBORN: '0-28 days',
  INFANT: '1-11 months',
  CHILD: '1-5 years',
  ADULT: '18+ years',
  ELDERLY: '60+ years',
};

// Time intervals for monitoring
export const MONITORING_INTERVALS = {
  MUAC_WEEKLY: 'weekly',
  MUAC_MONTHLY: 'monthly',
  VITALS_EVERY_4_HOURS: 'every 4 hours',
  VITALS_EVERY_SHIFT: 'every shift',
};

// Drug dosing weight bands for children (approximate)
export const PEDIATRIC_DOSING_WEIGHT_BANDS = [
  { minWeight: 3, maxWeight: 5, age: '0-1 month' },
  { minWeight: 5, maxWeight: 8, age: '1-3 months' },
  { minWeight: 8, maxWeight: 10, age: '3-6 months' },
  { minWeight: 10, maxWeight: 13, age: '6-12 months' },
  { minWeight: 13, maxWeight: 18, age: '1-2 years' },
  { minWeight: 18, maxWeight: 25, age: '2-5 years' },
  { minWeight: 25, maxWeight: 35, age: '5-10 years' },
  { minWeight: 35, maxWeight: 50, age: '10-14 years' },
];

// Common translations (will be expanded in i18n package)
export const SWAHILI_TRANSLATIONS = {
  patient: 'Patiens',
  registration: 'Uthibitisho',
  triage: 'Kujiandaa',
  consultation: 'Muwapo',
  pharmacy: 'Farmasi',
  nutrition: 'Nutrisyon',
  save: 'Linda',
  cancel: 'Acha',
  search: 'Pamu',
  submit: 'Chukua',
};

export const ARABIC_TRANSLATIONS = {
  patient: 'مريض',
  registration: 'تسجيل',
  triage: 'تصنيف',
  consultation: 'مشاورة',
  pharmacy: 'صيدلة',
  nutrition: 'غذاء',
  save: 'حفظ',
  cancel: 'إلغاء',
  search: 'بحث',
  submit: 'إرسال',
};

// RTL layout flag
export const IS_RTL = false; // true for Arabic/Somali, false for English/Swahili

// Color classes for MUAC
export const MUAC_COLOR_CLASSES = {
  red: 'bg-red-100 text-red-800',        // MUAC < 115mm
  yellow: 'bg-yellow-100 text-yellow-800', // MUAC 115-124mm
  green: 'bg-green-100 text-green-800',   // MUAC >= 125mm
};

// Color classes for ETAT
export const ETAT_COLOR_CLASSES = {
  red: 'bg-red-100 text-red-800',        // Immediate
  yellow: 'bg-yellow-100 text-yellow-800', // Delayed
  green: 'bg-green-100 text-green-800',   // Minor
};

// Gender options
export const GENDER_OPTIONS = [
  { value: 'Male', label: 'Male' },
  { value: 'Female', label: 'Female' },
  { value: 'Other', label: 'Other/Prefer not to say' },
];

// Age in months calculation
export function calculateAgeInMonths(dateOfBirth: Date): number {
  const today = new Date();
  const birthDate = new Date(dateOfBirth);
  let age = today.getMonth() - birthDate.getMonth();
  if (today.getDate() < birthDate.getDate()) age--;
  return age + today.getFullYear() * 12 - birthDate.getFullYear() * 12;
}

// Format date for display
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
}

// Calculate BMI
export function calculateBMI(weight: number, height: number): number {
  if (height <= 0 || weight <= 0) return 0;
  return (weight / (height / 100) ** 2).toFixed(1);
}

// BMI categories
export const BMI_CATEGORIES = {
  underweight: '< 18.5',
  normal: '18.5 - 24.9',
  overweight: '25 - 29.9',
  obese: '>= 30',
};

// MUAC categories for adults
export const ADULT_MUAC_CATEGORIES = {
  green: '>= 23cm',     // Normal nutritional status
  yellow: '21-22.9cm',  // At risk of malnutrition
  red: '< 21cm',        // Malnourished
};

// MUAC categories for children
export const CHILD_MUAC_CATEGORIES = {
  green: '>= 13cm',     // Normal
  yellow: '11.5-12.9cm', // At risk
  red: '< 11.5cm',      // Severely malnourished
};

// WHO Growth Chart references (simplified)
// These would normally be WHO reference data
export const WHO_GROWTH_CHART = {
  boys: {
    0: { weightKg: 3.3, lengthCm: 50 },
    1: { weightKg: 4.1, lengthCm: 54 },
    6: { weightKg: 7.2, lengthCm: 65 },
    12: { weightKg: 10.1, lengthCm: 73 },
    24: { weightKg: 14.2, lengthCm: 85 },
    36: { weightKg: 16.5, lengthCm: 93 },
    48: { weightKg: 17.8, lengthCm: 100 },
    60: { weightKg: 18.5, lengthCm: 106 },
  },
  girls: {
    0: { weightKg: 3.2, lengthCm: 49 },
    1: { weightKg: 4.0, lengthCm: 53 },
    6: { weightKg: 7.0, lengthCm: 64 },
    12: { weightKg: 9.8, lengthCm: 72 },
    24: { weightKg: 13.2, lengthCm: 84 },
    36: { weightKg: 15.0, lengthCm: 92 },
    48: { weightKg: 16.0, lengthCm: 99 },
    60: { weightKg: 16.5, lengthCm: 105 },
  },
];

export default {
  UserRole,
  PatientStatus,
  EncounterType,
  TriageColor,
  MuhcColor,
  DrugAllergyStatus,
  DrugInteractionSeverity,
  KEMLStatus,
  MUAC_THRESHOLDS,
  ETAT_COLORS,
  ICD11_LOCAL_TERMS,
  BillingStatus,
  ReferralStatus,
  UI_CONSTANTS,
  AGE_GROUPS,
  MONITORING_INTERVALS,
  PEDIATRIC_DOSING_WEIGHT_BANDS,
  SWAHILI_TRANSLATIONS,
  ARABIC_TRANSLATIONS,
  IS_RTL,
  MUAC_COLOR_CLASSES,
  ETAT_COLOR_CLASSES,
  GENDER_OPTIONS,
  calculateAgeInMonths,
  formatDate,
  calculateBMI,
  BMI_CATEGORIES,
  ADULT_MUAC_CATEGORIES,
  CHILD_MUAC_CATEGORIES,
  WHO_GROWTH_CHART,
};