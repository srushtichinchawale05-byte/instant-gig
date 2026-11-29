import type { Timestamp } from 'firebase/firestore';

export type AccountType = 'employer' | 'worker';
export type WorkMode = 'remote' | 'hybrid' | 'on-site';
export type BudgetType = 'fixed' | 'hourly';
export type DurationUnit = 'hours' | 'days' | 'weeks';
export type GigStatus = 'open' | 'in_progress' | 'completed' | 'cancelled';
export type EscrowStatus = 'unfunded' | 'held' | 'released';
export type ApplicationStatus = 'applied' | 'under_review' | 'selected' | 'rejected' | 'completed';
export type SlotStatus = 'available' | 'booked' | 'cancelled';

export const BLUEPRINT_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  TICKET_PATTERN: /^GIG-[A-Z0-9-]+$/,
  DISPLAY_NAME_MAX: 80,
  COMPANY_NAME_MAX: 100,
  HEADLINE_MAX: 140,
  LOCATION_MAX: 100,
  INDUSTRY_MAX: 80,
  EDUCATION_MAX: 160,
  UNIVERSITY_MAX: 100,
  CLASS_SCHEDULE_MAX: 140,
  RESUME_SUMMARY_MAX: 1500,
  COMPANY_BIO_MAX: 1200,
  URL_MAX: 500,
  AVAILABILITY_MAX: 80,
  SKILLS_MAX_PROFILE: 12,
  SKILLS_MAX_GIG: 8,
  SKILL_ITEM_MAX: 40,
  GIG_TITLE_MAX: 120,
  CATEGORY_MAX: 60,
  GIG_DESC_MAX: 3000,
  DURATION_LABEL_MAX: 40,
  SCHEDULE_FIT_MAX: 80,
  START_TIME_MAX: 80,
  COVER_NOTE_MAX: 1200,
  REVIEW_COMMENT_MAX: 1000,
  ENDORSEMENT_MAX: 600,
  HIGHLIGHT_TAG_MAX: 40,
  SEARCH_LABEL_MAX: 100,
  SEARCH_QUERY_MAX: 80,
  BUDGET_MAX: 100000,
} as const;

export interface UserAccount {
  uid: string;
  email: string;
  accountType: AccountType;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Profile {
  userId: string;
  accountType: AccountType;
  displayName: string;
  photoUrl?: string;
  headline: string;
  location: string;
  skills: string[];
  verifiedSkills?: string[];
  education?: string;
  resumeSummary?: string;
  resumeUrl?: string;
  availability?: string;
  studentVerified?: boolean;
  universityName?: string;
  classSchedule?: string;
  companyName?: string;
  industry?: string;
  companyBio?: string;
  website?: string;
  ratingAvg: number;
  ratingCount: number;
  completedGigsCount: number;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface Gig {
  id: string;
  ticketCode: string;
  employerId: string;
  employerName: string;
  companyName: string;
  employerPhotoUrl?: string;
  title: string;
  category: string;
  description: string;
  budgetType: BudgetType;
  budgetAmount: number;
  durationLabel: string;
  durationUnit: DurationUnit;
  durationValue: number;
  workMode: WorkMode;
  location: string;
  skills: string[];
  status: GigStatus;
  selectedWorkerId?: string;
  selectedApplicationId?: string;
  applicantsCount: number;
  escrowStatus?: EscrowStatus;
  escrowAmount?: number;
  checkInCode?: string;
  checkedInAt?: Timestamp | string;
  checkedOutAt?: Timestamp | string;
  studentFriendly?: boolean;
  scheduleFit?: string;
  startTimeLabel?: string;
  rebookedFromGigId?: string;
  isDemo: boolean;
  isShowcaseOnly?: boolean;
  postedAgoLabel?: string;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface AvailabilitySlot {
  id: string;
  workerId: string;
  workerName: string;
  workerPhotoUrl?: string;
  workerHeadline: string;
  workerEducation?: string;
  workerSkills: string[];
  title: string;
  slotDateLabel: string;
  timeWindow: string;
  durationHours: number;
  hourlyRate: number;
  workMode: WorkMode;
  location: string;
  studentFriendly: boolean;
  status: SlotStatus;
  bookedByEmployerId?: string;
  bookedByCompanyName?: string;
  bookedGigId?: string;
  isShowcaseOnly?: boolean;
  workerRating?: number;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface GigTemplate {
  id: string;
  label: string;
  title: string;
  category: string;
  description: string;
  budgetType: BudgetType;
  budgetAmount: number;
  durationValue: number;
  durationUnit: DurationUnit;
  workMode: WorkMode;
  skills: string[];
  studentFriendly: boolean;
  scheduleFit: string;
}

export interface Application {
  id: string;
  gigId: string;
  gigTitle: string;
  ticketCode: string;
  employerId: string;
  companyName: string;
  workerId: string;
  workerName: string;
  workerPhotoUrl?: string;
  workerHeadline: string;
  workerEducation?: string;
  workerResumeSummary?: string;
  workerSkills: string[];
  coverNote: string;
  proposedRate: number;
  availabilityNote: string;
  status: ApplicationStatus;
  employerReviewed: boolean;
  workerReviewed: boolean;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface SavedGig {
  id: string;
  workerId: string;
  gigId: string;
  gigTitle: string;
  ticketCode: string;
  companyName: string;
  budgetAmount: number;
  budgetType: BudgetType;
  durationLabel: string;
  workMode: WorkMode;
  createdAt?: Timestamp | string;
}

export interface Review {
  id: string;
  gigId: string;
  applicationId: string;
  ticketCode: string;
  gigTitle: string;
  reviewerId: string;
  reviewerName: string;
  reviewerAccountType: AccountType;
  targetUserId: string;
  rating: number;
  comment: string;
  createdAt?: Timestamp | string;
}

export interface Recommendation {
  id: string;
  workerId: string;
  employerId: string;
  employerName: string;
  companyName: string;
  gigId?: string;
  gigTitle?: string;
  highlightTag: string;
  endorsement: string;
  isPublic: boolean;
  createdAt?: Timestamp | string;
}

export interface SavedSearchAlert {
  id: string;
  userId: string;
  label: string;
  query?: string;
  category: string;
  workMode: 'all' | WorkMode;
  durationUnit: 'all' | DurationUnit;
  maxDurationDays?: number;
  studentOnly: boolean;
  notifyEnabled: boolean;
  createdAt?: Timestamp | string;
}

export interface SkillQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface SkillAssessment {
  id: string;
  badgeName: string;
  title: string;
  category: string;
  estimatedMinutes: number;
  questions: SkillQuestion[];
}

export function sanitizeString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export function sanitizeSkills(skills: string[], maxItems: number): string[] {
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const raw of skills) {
    const item = raw.trim().slice(0, BLUEPRINT_LIMITS.SKILL_ITEM_MAX);
    if (item && !seen.has(item.toLowerCase())) {
      seen.add(item.toLowerCase());
      cleaned.push(item);
      if (cleaned.length >= maxItems) break;
    }
  }
  return cleaned;
}

export function computeEscrowTotal(budgetType: BudgetType, budgetAmount: number, durationUnit: DurationUnit, durationValue: number): number {
  if (budgetType === 'fixed') return Math.round(budgetAmount);
  const multiplier = durationUnit === 'hours' ? durationValue : durationUnit === 'days' ? durationValue * 8 : durationValue * 30;
  return Math.round(budgetAmount * multiplier);
}

export function getGigDurationDays(gig: Gig): number {
  if (gig.durationUnit === 'hours') return Math.max(1, Math.ceil(gig.durationValue / 24));
  if (gig.durationUnit === 'days') return gig.durationValue;
  return gig.durationValue * 7;
}

export function gigMatchesSavedSearch(gig: Gig, alert: SavedSearchAlert): boolean {
  if (alert.workMode !== 'all' && gig.workMode !== alert.workMode) return false;
  if (alert.category !== 'All Categories' && gig.category !== alert.category) return false;
  if (alert.studentOnly && !gig.studentFriendly) return false;
  if (alert.maxDurationDays && getGigDurationDays(gig) > alert.maxDurationDays) return false;
  if (alert.durationUnit !== 'all' && !alert.maxDurationDays && gig.durationUnit !== alert.durationUnit) {
    return false;
  }
  const q = (alert.query || '').trim().toLowerCase();
  if (q) {
    const haystack = [
      gig.title,
      gig.companyName,
      gig.category,
      gig.description,
      ...gig.skills,
    ]
      .join(' ')
      .toLowerCase();
    if (!haystack.includes(q)) return false;
  }
  return true;
}
