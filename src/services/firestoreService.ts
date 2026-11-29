import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  BLUEPRINT_LIMITS,
  computeEscrowTotal,
  sanitizeSkills,
  sanitizeString,
  type AccountType,
  type Application,
  type ApplicationStatus,
  type AvailabilitySlot,
  type BudgetType,
  type DurationUnit,
  type Gig,
  type Profile,
  type Recommendation,
  type Review,
  type SavedGig,
  type SavedSearchAlert,
  type UserAccount,
  type WorkMode,
} from '../types/instantgig';

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function generateTicketCode(): string {
  const num = Math.floor(1000 + Math.random() * 8999);
  return `GIG-${num}`;
}

export function generateCheckInCode(): string {
  return String(Math.floor(1000 + Math.random() * 8999));
}

export async function fetchUserAccount(uid: string): Promise<UserAccount | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserAccount) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const path = `profiles/${userId}`;
  try {
    const snap = await getDoc(doc(db, 'profiles', userId));
    return snap.exists() ? (snap.data() as Profile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createAccountAndProfile(params: {
  uid: string;
  email: string;
  accountType: AccountType;
  displayName: string;
  headline: string;
  location: string;
  photoUrl?: string;
  skills: string[];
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
}): Promise<void> {
  const batch = writeBatch(db);
  const userRef = doc(db, 'users', params.uid);
  const profileRef = doc(db, 'profiles', params.uid);

  const userPayload = {
    uid: params.uid,
    email: sanitizeString(params.email, 254),
    accountType: params.accountType,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const profilePayload: Record<string, unknown> = {
    userId: params.uid,
    accountType: params.accountType,
    displayName:
      sanitizeString(params.displayName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX) ||
      'InstantGig Member',
    headline:
      sanitizeString(params.headline, BLUEPRINT_LIMITS.HEADLINE_MAX) ||
      'Ready for short-term gigs',
    location:
      sanitizeString(params.location, BLUEPRINT_LIMITS.LOCATION_MAX) || 'Remote',
    skills: sanitizeSkills(params.skills, BLUEPRINT_LIMITS.SKILLS_MAX_PROFILE),
    ratingAvg: 0,
    ratingCount: 0,
    completedGigsCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (params.photoUrl?.trim()) {
    profilePayload.photoUrl = sanitizeString(params.photoUrl, BLUEPRINT_LIMITS.URL_MAX);
  }
  if (params.education?.trim()) {
    profilePayload.education = sanitizeString(params.education, BLUEPRINT_LIMITS.EDUCATION_MAX);
  }
  if (params.resumeSummary?.trim()) {
    profilePayload.resumeSummary = sanitizeString(
      params.resumeSummary,
      BLUEPRINT_LIMITS.RESUME_SUMMARY_MAX
    );
  }
  if (params.resumeUrl?.trim()) {
    profilePayload.resumeUrl = sanitizeString(params.resumeUrl, BLUEPRINT_LIMITS.URL_MAX);
  }
  if (params.availability?.trim()) {
    profilePayload.availability = sanitizeString(
      params.availability,
      BLUEPRINT_LIMITS.AVAILABILITY_MAX
    );
  }
  if (typeof params.studentVerified === 'boolean') {
    profilePayload.studentVerified = params.studentVerified;
  }
  if (params.universityName?.trim()) {
    profilePayload.universityName = sanitizeString(
      params.universityName,
      BLUEPRINT_LIMITS.UNIVERSITY_MAX
    );
  }
  if (params.classSchedule?.trim()) {
    profilePayload.classSchedule = sanitizeString(
      params.classSchedule,
      BLUEPRINT_LIMITS.CLASS_SCHEDULE_MAX
    );
  }
  if (params.companyName?.trim()) {
    profilePayload.companyName = sanitizeString(
      params.companyName,
      BLUEPRINT_LIMITS.COMPANY_NAME_MAX
    );
  }
  if (params.industry?.trim()) {
    profilePayload.industry = sanitizeString(params.industry, BLUEPRINT_LIMITS.INDUSTRY_MAX);
  }
  if (params.companyBio?.trim()) {
    profilePayload.companyBio = sanitizeString(
      params.companyBio,
      BLUEPRINT_LIMITS.COMPANY_BIO_MAX
    );
  }
  if (params.website?.trim()) {
    profilePayload.website = sanitizeString(params.website, BLUEPRINT_LIMITS.URL_MAX);
  }

  batch.set(userRef, userPayload);
  batch.set(profileRef, profilePayload);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${params.uid}`);
  }
}

export async function switchAccountTrack(
  uid: string,
  newAccountType: AccountType
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', uid), {
    accountType: newAccountType,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'profiles', uid), {
    accountType: newAccountType,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `profiles/${uid}`);
  }
}

export async function updateProfileInfo(
  uid: string,
  updates: {
    accountType?: AccountType;
    displayName: string;
    headline: string;
    location: string;
    photoUrl?: string;
    skills: string[];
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
  },
  switchAccountType = false
): Promise<void> {
  const batch = writeBatch(db);
  const profileRef = doc(db, 'profiles', uid);

  const payload: Record<string, unknown> = {
    displayName:
      sanitizeString(updates.displayName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX) ||
      'Member',
    headline:
      sanitizeString(updates.headline, BLUEPRINT_LIMITS.HEADLINE_MAX) ||
      'InstantGig Member',
    location:
      sanitizeString(updates.location, BLUEPRINT_LIMITS.LOCATION_MAX) || 'Remote',
    skills: sanitizeSkills(updates.skills, BLUEPRINT_LIMITS.SKILLS_MAX_PROFILE),
    photoUrl: sanitizeString(updates.photoUrl || '', BLUEPRINT_LIMITS.URL_MAX),
    education: sanitizeString(updates.education || '', BLUEPRINT_LIMITS.EDUCATION_MAX),
    resumeSummary: sanitizeString(
      updates.resumeSummary || '',
      BLUEPRINT_LIMITS.RESUME_SUMMARY_MAX
    ),
    resumeUrl: sanitizeString(updates.resumeUrl || '', BLUEPRINT_LIMITS.URL_MAX),
    availability: sanitizeString(
      updates.availability || '',
      BLUEPRINT_LIMITS.AVAILABILITY_MAX
    ),
    studentVerified: Boolean(updates.studentVerified),
    universityName: sanitizeString(
      updates.universityName || '',
      BLUEPRINT_LIMITS.UNIVERSITY_MAX
    ),
    classSchedule: sanitizeString(
      updates.classSchedule || '',
      BLUEPRINT_LIMITS.CLASS_SCHEDULE_MAX
    ),
    companyName: sanitizeString(
      updates.companyName || '',
      BLUEPRINT_LIMITS.COMPANY_NAME_MAX
    ),
    industry: sanitizeString(updates.industry || '', BLUEPRINT_LIMITS.INDUSTRY_MAX),
    companyBio: sanitizeString(
      updates.companyBio || '',
      BLUEPRINT_LIMITS.COMPANY_BIO_MAX
    ),
    website: sanitizeString(updates.website || '', BLUEPRINT_LIMITS.URL_MAX),
    updatedAt: serverTimestamp(),
  };

  if (updates.accountType) {
    payload.accountType = updates.accountType;
  }

  batch.update(profileRef, payload);

  if (switchAccountType && updates.accountType) {
    batch.update(doc(db, 'users', uid), {
      accountType: updates.accountType,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `profiles/${uid}`);
  }
}

export async function createGig(params: {
  employerId: string;
  employerName: string;
  companyName: string;
  employerPhotoUrl?: string;
  title: string;
  category: string;
  description: string;
  budgetType: BudgetType;
  budgetAmount: number;
  durationUnit: DurationUnit;
  durationValue: number;
  workMode: WorkMode;
  location: string;
  skills: string[];
  studentFriendly?: boolean;
  scheduleFit?: string;
  startTimeLabel?: string;
  isDemo?: boolean;
}): Promise<string> {
  const gigId = generateId('gig');
  const cleanDurationValue = Math.max(1, Math.min(90, Math.round(params.durationValue)));
  const unitLabel =
    cleanDurationValue === 1
      ? params.durationUnit.slice(0, -1)
      : params.durationUnit;
  const formattedUnit = unitLabel.charAt(0).toUpperCase() + unitLabel.slice(1);
  const durationLabel = sanitizeString(
    `${cleanDurationValue} ${formattedUnit}`,
    BLUEPRINT_LIMITS.DURATION_LABEL_MAX
  );

  const cleanSkills = sanitizeSkills(params.skills, BLUEPRINT_LIMITS.SKILLS_MAX_GIG);
  const finalSkills = cleanSkills.length > 0 ? cleanSkills : ['General Support'];
  const cleanBudget = Math.max(
    1,
    Math.min(BLUEPRINT_LIMITS.BUDGET_MAX, Number(params.budgetAmount) || 50)
  );
  const escrowAmount = computeEscrowTotal(
    params.budgetType,
    cleanBudget,
    params.durationUnit,
    cleanDurationValue
  );

  const payload: Record<string, unknown> = {
    ticketCode: generateTicketCode(),
    employerId: params.employerId,
    employerName:
      sanitizeString(params.employerName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX) ||
      'Hiring Manager',
    companyName:
      sanitizeString(params.companyName, BLUEPRINT_LIMITS.COMPANY_NAME_MAX) ||
      'Independent Team',
    title: sanitizeString(params.title, BLUEPRINT_LIMITS.GIG_TITLE_MAX),
    category:
      sanitizeString(params.category, BLUEPRINT_LIMITS.CATEGORY_MAX) ||
      'Design & Creative',
    description: sanitizeString(params.description, BLUEPRINT_LIMITS.GIG_DESC_MAX),
    budgetType: params.budgetType,
    budgetAmount: cleanBudget,
    escrowStatus: 'unfunded',
    escrowAmount,
    durationLabel,
    durationUnit: params.durationUnit,
    durationValue: cleanDurationValue,
    workMode: params.workMode,
    location:
      sanitizeString(params.location, BLUEPRINT_LIMITS.LOCATION_MAX) || 'Remote',
    skills: finalSkills,
    studentFriendly: Boolean(params.studentFriendly),
    status: 'open',
    applicantsCount: 0,
    isDemo: Boolean(params.isDemo),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (params.employerPhotoUrl?.trim()) {
    payload.employerPhotoUrl = sanitizeString(
      params.employerPhotoUrl,
      BLUEPRINT_LIMITS.URL_MAX
    );
  }
  if (params.scheduleFit?.trim()) {
    payload.scheduleFit = sanitizeString(
      params.scheduleFit,
      BLUEPRINT_LIMITS.SCHEDULE_FIT_MAX
    );
  }
  if (params.startTimeLabel?.trim()) {
    payload.startTimeLabel = sanitizeString(
      params.startTimeLabel,
      BLUEPRINT_LIMITS.START_TIME_MAX
    );
  }

  try {
    await setDoc(doc(db, 'gigs', gigId), payload);
    return gigId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `gigs/${gigId}`);
  }
}

export async function cancelGig(gigId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'gigs', gigId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `gigs/${gigId}`);
  }
}

// --- Instant-Book Availability Slots ---

export async function createAvailabilitySlot(params: {
  workerProfile: Profile;
  title: string;
  slotDateLabel: string;
  timeWindow: string;
  durationHours: number;
  hourlyRate: number;
  workMode: WorkMode;
  location: string;
  studentFriendly: boolean;
}): Promise<string> {
  const slotId = generateId('slot');
  const payload: Record<string, unknown> = {
    workerId: params.workerProfile.userId,
    workerName: sanitizeString(
      params.workerProfile.displayName,
      BLUEPRINT_LIMITS.DISPLAY_NAME_MAX
    ),
    workerHeadline: sanitizeString(
      params.workerProfile.headline,
      BLUEPRINT_LIMITS.HEADLINE_MAX
    ),
    workerSkills: sanitizeSkills(
      params.workerProfile.skills || [],
      BLUEPRINT_LIMITS.SKILLS_MAX_PROFILE
    ),
    title: sanitizeString(params.title, BLUEPRINT_LIMITS.GIG_TITLE_MAX),
    slotDateLabel: sanitizeString(params.slotDateLabel, 60),
    timeWindow: sanitizeString(params.timeWindow, 60),
    durationHours: Math.max(1, Math.min(40, Math.round(params.durationHours))),
    hourlyRate: Math.max(10, Math.min(5000, Number(params.hourlyRate) || 30)),
    workMode: params.workMode,
    location:
      sanitizeString(params.location, BLUEPRINT_LIMITS.LOCATION_MAX) || 'Remote',
    studentFriendly: Boolean(params.studentFriendly),
    status: 'available',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (params.workerProfile.photoUrl?.trim()) {
    payload.workerPhotoUrl = sanitizeString(
      params.workerProfile.photoUrl,
      BLUEPRINT_LIMITS.URL_MAX
    );
  }
  if (params.workerProfile.education?.trim()) {
    payload.workerEducation = sanitizeString(
      params.workerProfile.education,
      BLUEPRINT_LIMITS.EDUCATION_MAX
    );
  }

  try {
    await setDoc(doc(db, 'availabilitySlots', slotId), payload);
    return slotId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `availabilitySlots/${slotId}`);
  }
}

export async function cancelAvailabilitySlot(slotId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'availabilitySlots', slotId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `availabilitySlots/${slotId}`);
  }
}

export async function bookAvailabilitySlot(
  slot: AvailabilitySlot,
  employerProfile: Profile
): Promise<string> {
  const gigId = generateId('gig');
  const applicationId = `${gigId}_${slot.workerId}`;
  const ticketCode = generateTicketCode();
  const checkInCode = generateCheckInCode();
  const escrowAmount = Math.round(slot.hourlyRate * slot.durationHours);
  const companyName = sanitizeString(
    employerProfile.companyName || employerProfile.displayName,
    BLUEPRINT_LIMITS.COMPANY_NAME_MAX
  );

  const batch = writeBatch(db);

  const gigPayload: Record<string, unknown> = {
    ticketCode,
    employerId: employerProfile.userId,
    employerName: sanitizeString(
      employerProfile.displayName,
      BLUEPRINT_LIMITS.DISPLAY_NAME_MAX
    ),
    companyName,
    title: sanitizeString(slot.title, BLUEPRINT_LIMITS.GIG_TITLE_MAX),
    category: 'Instant-Book Sprint',
    description: `Direct instant-book session for ${slot.slotDateLabel} (${slot.timeWindow}). Funds held in escrow-lite and released immediately upon check-out completion.`,
    budgetType: 'fixed',
    budgetAmount: escrowAmount,
    escrowStatus: 'held',
    escrowAmount,
    checkInCode,
    durationLabel: `${slot.durationHours} Hours`,
    durationUnit: 'hours',
    durationValue: slot.durationHours,
    workMode: slot.workMode,
    location: sanitizeString(slot.location, BLUEPRINT_LIMITS.LOCATION_MAX),
    skills:
      slot.workerSkills.length > 0
        ? slot.workerSkills.slice(0, BLUEPRINT_LIMITS.SKILLS_MAX_GIG)
        : ['Instant-Book'],
    studentFriendly: slot.studentFriendly,
    startTimeLabel: sanitizeString(
      `${slot.slotDateLabel} · ${slot.timeWindow}`,
      BLUEPRINT_LIMITS.START_TIME_MAX
    ),
    status: 'in_progress',
    selectedWorkerId: slot.workerId,
    selectedApplicationId: applicationId,
    applicantsCount: 1,
    isDemo: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (employerProfile.photoUrl?.trim()) {
    gigPayload.employerPhotoUrl = sanitizeString(
      employerProfile.photoUrl,
      BLUEPRINT_LIMITS.URL_MAX
    );
  }

  const appPayload: Record<string, unknown> = {
    gigId,
    gigTitle: sanitizeString(slot.title, BLUEPRINT_LIMITS.GIG_TITLE_MAX),
    ticketCode,
    employerId: employerProfile.userId,
    companyName,
    workerId: slot.workerId,
    workerName: sanitizeString(slot.workerName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX),
    workerHeadline: sanitizeString(
      slot.workerHeadline,
      BLUEPRINT_LIMITS.HEADLINE_MAX
    ),
    workerSkills: sanitizeSkills(
      slot.workerSkills || [],
      BLUEPRINT_LIMITS.SKILLS_MAX_PROFILE
    ),
    coverNote: `Direct Instant-Book slot reserved for ${slot.slotDateLabel} (${slot.timeWindow}).`,
    proposedRate: escrowAmount,
    availabilityNote: sanitizeString(
      `${slot.slotDateLabel} · ${slot.timeWindow}`,
      BLUEPRINT_LIMITS.AVAILABILITY_MAX
    ),
    status: 'selected',
    employerReviewed: false,
    workerReviewed: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (slot.workerPhotoUrl?.trim()) {
    appPayload.workerPhotoUrl = sanitizeString(
      slot.workerPhotoUrl,
      BLUEPRINT_LIMITS.URL_MAX
    );
  }
  if (slot.workerEducation?.trim()) {
    appPayload.workerEducation = sanitizeString(
      slot.workerEducation,
      BLUEPRINT_LIMITS.EDUCATION_MAX
    );
  }

  batch.set(doc(db, 'gigs', gigId), gigPayload);
  batch.set(doc(db, 'applications', applicationId), appPayload);

  if (!slot.isShowcaseOnly) {
    batch.update(doc(db, 'availabilitySlots', slot.id), {
      status: 'booked',
      bookedByEmployerId: employerProfile.userId,
      bookedByCompanyName: companyName,
      bookedGigId: gigId,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return gigId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `gigs/${gigId}`);
  }
}

// --- 1-Tap Rebook Completed Worker ---

export async function rebookCompletedApplication(
  sourceApp: Application,
  sourceGig: Gig | undefined,
  employerProfile: Profile
): Promise<string> {
  const gigId = generateId('gig');
  const applicationId = `${gigId}_${sourceApp.workerId}`;
  const ticketCode = generateTicketCode();
  const checkInCode = generateCheckInCode();
  const budgetAmount = sourceGig?.budgetAmount || sourceApp.proposedRate || 250;
  const durationUnit = sourceGig?.durationUnit || 'hours';
  const durationValue = sourceGig?.durationValue || 4;
  const durationLabel = sourceGig?.durationLabel || '4 Hours';
  const escrowAmount = computeEscrowTotal(
    sourceGig?.budgetType || 'fixed',
    budgetAmount,
    durationUnit,
    durationValue
  );

  const companyName = sanitizeString(
    employerProfile.companyName || employerProfile.displayName,
    BLUEPRINT_LIMITS.COMPANY_NAME_MAX
  );

  const batch = writeBatch(db);

  const gigPayload: Record<string, unknown> = {
    ticketCode,
    employerId: employerProfile.userId,
    employerName: sanitizeString(
      employerProfile.displayName,
      BLUEPRINT_LIMITS.DISPLAY_NAME_MAX
    ),
    companyName,
    title: sanitizeString(
      `${sourceApp.gigTitle} (Rebook)`,
      BLUEPRINT_LIMITS.GIG_TITLE_MAX
    ),
    category: sourceGig?.category || 'Repeat Booking',
    description:
      sourceGig?.description ||
      `1-tap repeat booking for ${sourceApp.workerName} based on prior completed ticket ${sourceApp.ticketCode}.`,
    budgetType: sourceGig?.budgetType || 'fixed',
    budgetAmount,
    escrowStatus: 'held',
    escrowAmount,
    checkInCode,
    durationLabel,
    durationUnit,
    durationValue,
    workMode: sourceGig?.workMode || 'on-site',
    location: sourceGig?.location || employerProfile.location || 'Remote',
    skills:
      sourceGig?.skills && sourceGig.skills.length > 0
        ? sourceGig.skills
        : ['Repeat Engagement'],
    studentFriendly: Boolean(sourceGig?.studentFriendly),
    startTimeLabel: 'Rebooked · Starts today',
    rebookedFromGigId: sourceApp.gigId,
    status: 'in_progress',
    selectedWorkerId: sourceApp.workerId,
    selectedApplicationId: applicationId,
    applicantsCount: 1,
    isDemo: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (employerProfile.photoUrl?.trim()) {
    gigPayload.employerPhotoUrl = sanitizeString(
      employerProfile.photoUrl,
      BLUEPRINT_LIMITS.URL_MAX
    );
  }

  const appPayload: Record<string, unknown> = {
    gigId,
    gigTitle: sanitizeString(
      `${sourceApp.gigTitle} (Rebook)`,
      BLUEPRINT_LIMITS.GIG_TITLE_MAX
    ),
    ticketCode,
    employerId: employerProfile.userId,
    companyName,
    workerId: sourceApp.workerId,
    workerName: sanitizeString(sourceApp.workerName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX),
    workerHeadline: sanitizeString(
      sourceApp.workerHeadline,
      BLUEPRINT_LIMITS.HEADLINE_MAX
    ),
    workerSkills: sanitizeSkills(
      sourceApp.workerSkills || [],
      BLUEPRINT_LIMITS.SKILLS_MAX_PROFILE
    ),
    coverNote: `1-tap rebook from completed ticket ${sourceApp.ticketCode}.`,
    proposedRate: sourceApp.proposedRate || budgetAmount,
    availabilityNote: 'Confirmed repeat engagement',
    status: 'selected',
    employerReviewed: false,
    workerReviewed: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (sourceApp.workerPhotoUrl?.trim()) {
    appPayload.workerPhotoUrl = sourceApp.workerPhotoUrl;
  }
  if (sourceApp.workerEducation?.trim()) {
    appPayload.workerEducation = sourceApp.workerEducation;
  }

  batch.set(doc(db, 'gigs', gigId), gigPayload);
  batch.set(doc(db, 'applications', applicationId), appPayload);

  try {
    await batch.commit();
    return gigId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `gigs/${gigId}`);
  }
}

// --- Applications, Selection, Check-In / Check-Out ---

export async function submitApplication(params: {
  gig: Gig;
  workerProfile: Profile;
  coverNote: string;
  proposedRate: number;
  availabilityNote: string;
}): Promise<string> {
  const applicationId = `${params.gig.id}_${params.workerProfile.userId}`;
  const batch = writeBatch(db);

  const appPayload: Record<string, unknown> = {
    gigId: params.gig.id,
    gigTitle: sanitizeString(params.gig.title, BLUEPRINT_LIMITS.GIG_TITLE_MAX),
    ticketCode: sanitizeString(params.gig.ticketCode, 24),
    employerId: params.gig.employerId,
    companyName: sanitizeString(
      params.gig.companyName,
      BLUEPRINT_LIMITS.COMPANY_NAME_MAX
    ),
    workerId: params.workerProfile.userId,
    workerName: sanitizeString(
      params.workerProfile.displayName,
      BLUEPRINT_LIMITS.DISPLAY_NAME_MAX
    ),
    workerHeadline: sanitizeString(
      params.workerProfile.headline,
      BLUEPRINT_LIMITS.HEADLINE_MAX
    ),
    workerSkills: sanitizeSkills(
      params.workerProfile.skills || [],
      BLUEPRINT_LIMITS.SKILLS_MAX_PROFILE
    ),
    coverNote: sanitizeString(params.coverNote, BLUEPRINT_LIMITS.COVER_NOTE_MAX),
    proposedRate: Math.max(
      1,
      Math.min(
        BLUEPRINT_LIMITS.BUDGET_MAX,
        Number(params.proposedRate) || params.gig.budgetAmount
      )
    ),
    availabilityNote:
      sanitizeString(params.availabilityNote, BLUEPRINT_LIMITS.AVAILABILITY_MAX) ||
      'Available immediately',
    status: 'applied',
    employerReviewed: false,
    workerReviewed: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (params.workerProfile.photoUrl?.trim()) {
    appPayload.workerPhotoUrl = sanitizeString(
      params.workerProfile.photoUrl,
      BLUEPRINT_LIMITS.URL_MAX
    );
  }
  if (params.workerProfile.education?.trim()) {
    appPayload.workerEducation = sanitizeString(
      params.workerProfile.education,
      BLUEPRINT_LIMITS.EDUCATION_MAX
    );
  }
  if (params.workerProfile.resumeSummary?.trim()) {
    appPayload.workerResumeSummary = sanitizeString(
      params.workerProfile.resumeSummary,
      BLUEPRINT_LIMITS.RESUME_SUMMARY_MAX
    );
  }

  batch.set(doc(db, 'applications', applicationId), appPayload);
  batch.update(doc(db, 'gigs', params.gig.id), {
    applicantsCount: increment(1),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return applicationId;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `applications/${applicationId}`
    );
  }
}

export async function updateApplicationStatus(
  applicationId: string,
  newStatus: Exclude<ApplicationStatus, 'applied' | 'completed' | 'selected'>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'applications', applicationId), {
      status: newStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `applications/${applicationId}`
    );
  }
}

export async function selectApplicantForGig(
  application: Application,
  gig?: Gig
): Promise<void> {
  const batch = writeBatch(db);
  const checkInCode = generateCheckInCode();
  const escrowAmount = gig
    ? computeEscrowTotal(
        gig.budgetType,
        application.proposedRate || gig.budgetAmount,
        gig.durationUnit,
        gig.durationValue
      )
    : Math.round(application.proposedRate);

  batch.update(doc(db, 'applications', application.id), {
    status: 'selected',
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'gigs', application.gigId), {
    status: 'in_progress',
    selectedWorkerId: application.workerId,
    selectedApplicationId: application.id,
    escrowStatus: 'held',
    escrowAmount,
    checkInCode,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `gigs/${application.gigId}`);
  }
}

export async function workerCheckInGig(gigId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'gigs', gigId), {
      checkedInAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `gigs/${gigId}`);
  }
}

export async function workerCheckOutAndComplete(
  gigId: string,
  applicationId: string
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'gigs', gigId), {
    status: 'completed',
    escrowStatus: 'released',
    checkedOutAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'applications', applicationId), {
    status: 'completed',
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `gigs/${gigId}`);
  }
}

export async function markGigAndApplicationCompleted(
  gigId: string,
  applicationId: string
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'gigs', gigId), {
    status: 'completed',
    escrowStatus: 'released',
    checkedOutAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'applications', applicationId), {
    status: 'completed',
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `gigs/${gigId}`);
  }
}

export async function toggleSavedGig(
  workerId: string,
  gig: Gig,
  currentlySaved: boolean
): Promise<void> {
  const saveId = `${workerId}_${gig.id}`;
  const ref = doc(db, 'savedGigs', saveId);

  try {
    if (currentlySaved) {
      await deleteDoc(ref);
    } else {
      await setDoc(ref, {
        workerId,
        gigId: gig.id,
        gigTitle: sanitizeString(gig.title, BLUEPRINT_LIMITS.GIG_TITLE_MAX),
        ticketCode: sanitizeString(gig.ticketCode, 24),
        companyName: sanitizeString(
          gig.companyName,
          BLUEPRINT_LIMITS.COMPANY_NAME_MAX
        ),
        budgetAmount: gig.budgetAmount,
        budgetType: gig.budgetType,
        durationLabel: sanitizeString(
          gig.durationLabel,
          BLUEPRINT_LIMITS.DURATION_LABEL_MAX
        ),
        workMode: gig.workMode,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      currentlySaved ? OperationType.DELETE : OperationType.CREATE,
      `savedGigs/${saveId}`
    );
  }
}

export async function submitMutualReview(params: {
  application: Application;
  reviewerProfile: Profile;
  targetUserId: string;
  rating: number;
  comment: string;
}): Promise<void> {
  const reviewId = `${params.application.id}_${params.reviewerProfile.userId}`;
  const batch = writeBatch(db);

  batch.set(doc(db, 'reviews', reviewId), {
    gigId: params.application.gigId,
    applicationId: params.application.id,
    ticketCode: sanitizeString(params.application.ticketCode, 24),
    gigTitle: sanitizeString(
      params.application.gigTitle,
      BLUEPRINT_LIMITS.GIG_TITLE_MAX
    ),
    reviewerId: params.reviewerProfile.userId,
    reviewerName: sanitizeString(
      params.reviewerProfile.companyName || params.reviewerProfile.displayName,
      BLUEPRINT_LIMITS.DISPLAY_NAME_MAX
    ),
    reviewerAccountType: params.reviewerProfile.accountType,
    targetUserId: params.targetUserId,
    rating: Math.max(1, Math.min(5, Math.round(params.rating))),
    comment: sanitizeString(params.comment, BLUEPRINT_LIMITS.REVIEW_COMMENT_MAX),
    createdAt: serverTimestamp(),
  });

  const appUpdate =
    params.reviewerProfile.accountType === 'employer'
      ? { employerReviewed: true, updatedAt: serverTimestamp() }
      : { workerReviewed: true, updatedAt: serverTimestamp() };

  batch.update(doc(db, 'applications', params.application.id), appUpdate);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `reviews/${reviewId}`);
  }
}

// --- Employer Recommendations (Written Endorsements) ---

export async function createRecommendation(params: {
  workerId: string;
  employerProfile: Profile;
  gigId?: string;
  gigTitle?: string;
  highlightTag: string;
  endorsement: string;
}): Promise<string> {
  const recId = generateId('rec');
  const payload: Record<string, unknown> = {
    workerId: params.workerId,
    employerId: params.employerProfile.userId,
    employerName: sanitizeString(
      params.employerProfile.displayName,
      BLUEPRINT_LIMITS.DISPLAY_NAME_MAX
    ),
    companyName: sanitizeString(
      params.employerProfile.companyName || params.employerProfile.displayName,
      BLUEPRINT_LIMITS.COMPANY_NAME_MAX
    ),
    highlightTag: sanitizeString(
      params.highlightTag,
      BLUEPRINT_LIMITS.HIGHLIGHT_TAG_MAX
    ),
    endorsement: sanitizeString(
      params.endorsement,
      BLUEPRINT_LIMITS.ENDORSEMENT_MAX
    ),
    isPublic: true,
    createdAt: serverTimestamp(),
  };

  if (params.gigId?.trim()) {
    payload.gigId = params.gigId.trim();
  }
  if (params.gigTitle?.trim()) {
    payload.gigTitle = sanitizeString(
      params.gigTitle,
      BLUEPRINT_LIMITS.GIG_TITLE_MAX
    );
  }

  try {
    await setDoc(doc(db, 'recommendations', recId), payload);
    return recId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `recommendations/${recId}`);
  }
}

// --- Saved Searches & Job Alerts ---

export async function createSavedSearchAlert(params: {
  userId: string;
  label: string;
  query?: string;
  category: string;
  workMode: 'all' | WorkMode;
  durationUnit: 'all' | DurationUnit;
  maxDurationDays?: number;
  studentOnly: boolean;
}): Promise<string> {
  const searchId = generateId('alert');
  const payload: Record<string, unknown> = {
    userId: params.userId,
    label: sanitizeString(params.label, BLUEPRINT_LIMITS.SEARCH_LABEL_MAX),
    category: sanitizeString(params.category, BLUEPRINT_LIMITS.CATEGORY_MAX) || 'All Categories',
    workMode: params.workMode,
    durationUnit: params.durationUnit,
    studentOnly: Boolean(params.studentOnly),
    notifyEnabled: true,
    createdAt: serverTimestamp(),
  };

  if (params.query?.trim()) {
    payload.query = sanitizeString(params.query, BLUEPRINT_LIMITS.SEARCH_QUERY_MAX);
  }
  if (params.maxDurationDays && params.maxDurationDays >= 1) {
    payload.maxDurationDays = Math.min(90, Math.round(params.maxDurationDays));
  }

  try {
    await setDoc(doc(db, 'savedSearches', searchId), payload);
    return searchId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `savedSearches/${searchId}`);
  }
}

export async function toggleSavedSearchAlert(
  searchId: string,
  notifyEnabled: boolean
): Promise<void> {
  try {
    await updateDoc(doc(db, 'savedSearches', searchId), {
      notifyEnabled,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `savedSearches/${searchId}`);
  }
}

export async function deleteSavedSearchAlert(searchId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'savedSearches', searchId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `savedSearches/${searchId}`);
  }
}

// --- Verified Skill Assessments ---

export async function awardVerifiedSkillBadge(
  userId: string,
  existingVerifiedSkills: string[],
  existingSkills: string[],
  badgeName: string
): Promise<void> {
  const updatedVerified = sanitizeSkills(
    [...existingVerifiedSkills, badgeName],
    BLUEPRINT_LIMITS.SKILLS_MAX_PROFILE
  );
  const updatedSkills = sanitizeSkills(
    [...existingSkills, badgeName],
    BLUEPRINT_LIMITS.SKILLS_MAX_PROFILE
  );

  try {
    await updateDoc(doc(db, 'profiles', userId), {
      verifiedSkills: updatedVerified,
      skills: updatedSkills,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `profiles/${userId}`);
  }
}

// --- Real-time Subscriptions ---

function toMillis(val: unknown): number {
  if (!val) return 0;
  if (
    typeof val === 'object' &&
    val !== null &&
    'toMillis' in val &&
    typeof (val as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export function subscribeToOpenGigs(onData: (gigs: Gig[]) => void): Unsubscribe {
  const q = query(collection(db, 'gigs'), where('status', '==', 'open'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Gig, 'id'>) }))
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'gigs');
    }
  );
}

export function subscribeToWorkerAssignedGigs(
  workerId: string,
  onData: (gigs: Gig[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'gigs'),
    where('status', 'in', ['in_progress', 'completed'])
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Gig, 'id'>) }))
        .filter((g) => g.selectedWorkerId === workerId)
        .sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'gigs');
    }
  );
}

export function subscribeToEmployerGigs(
  employerId: string,
  onData: (gigs: Gig[]) => void
): Unsubscribe {
  const q = query(collection(db, 'gigs'), where('employerId', '==', employerId));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Gig, 'id'>) }))
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'gigs');
    }
  );
}

export function subscribeToAvailableSlots(
  onData: (slots: AvailabilitySlot[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'availabilitySlots'),
    where('status', '==', 'available')
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AvailabilitySlot, 'id'>),
        }))
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'availabilitySlots');
    }
  );
}

export function subscribeToWorkerSlots(
  workerId: string,
  onData: (slots: AvailabilitySlot[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'availabilitySlots'),
    where('workerId', '==', workerId)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AvailabilitySlot, 'id'>),
        }))
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'availabilitySlots');
    }
  );
}

export function subscribeToWorkerApplications(
  workerId: string,
  onData: (apps: Application[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'applications'),
    where('workerId', '==', workerId)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Application, 'id'>),
        }))
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'applications');
    }
  );
}

export function subscribeToEmployerApplications(
  employerId: string,
  onData: (apps: Application[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'applications'),
    where('employerId', '==', employerId)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Application, 'id'>),
        }))
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'applications');
    }
  );
}

export function subscribeToSavedGigs(
  workerId: string,
  onData: (saved: SavedGig[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'savedGigs'),
    where('workerId', '==', workerId)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SavedGig, 'id'>),
        }))
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'savedGigs');
    }
  );
}

export function subscribeToUserReviews(
  targetUserId: string,
  onData: (reviews: Review[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'reviews'),
    where('rating', '>=', 1),
    where('rating', '<=', 5)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Review, 'id'>),
        }))
        .filter((r) => r.targetUserId === targetUserId)
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'reviews');
    }
  );
}

export function subscribeToWorkerRecommendations(
  workerId: string,
  onData: (recs: Recommendation[]) => void
): Unsubscribe {
  const q = query(collection(db, 'recommendations'), where('isPublic', '==', true));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Recommendation, 'id'>),
        }))
        .filter((r) => r.workerId === workerId)
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'recommendations');
    }
  );
}

export function subscribeToSavedSearches(
  userId: string,
  onData: (alerts: SavedSearchAlert[]) => void
): Unsubscribe {
  const q = query(collection(db, 'savedSearches'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SavedSearchAlert, 'id'>),
        }))
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'savedSearches');
    }
  );
}
