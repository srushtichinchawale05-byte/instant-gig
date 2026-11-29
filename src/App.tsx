import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  Bell,
  BellPlus,
  Briefcase,
  CalendarClock,
  GraduationCap,
  Search,
  SlidersHorizontal,
  Trash2,
  UserCheck,
  Zap,
} from 'lucide-react';
import { auth } from './lib/firebase';
import {
  GIG_CATEGORIES,
  HERO_WORKSPACE_IMG,
  SHOWCASE_AVAILABILITY_SLOTS,
  SHOWCASE_GIGS,
} from './data/showcaseData';
import {
  bookAvailabilitySlot,
  createSavedSearchAlert,
  deleteSavedSearchAlert,
  fetchProfile,
  fetchUserAccount,
  rebookCompletedApplication,
  subscribeToAvailableSlots,
  subscribeToEmployerApplications,
  subscribeToEmployerGigs,
  subscribeToOpenGigs,
  subscribeToSavedGigs,
  subscribeToSavedSearches,
  subscribeToUserReviews,
  subscribeToWorkerApplications,
  subscribeToWorkerAssignedGigs,
  subscribeToWorkerRecommendations,
  subscribeToWorkerSlots,
  switchAccountTrack,
  toggleSavedGig,
  toggleSavedSearchAlert,
} from './services/firestoreService';
import {
  gigMatchesSavedSearch,
  type AccountType,
  type Application,
  type AvailabilitySlot,
  type BudgetType,
  type DurationUnit,
  type Gig,
  type Profile,
  type Recommendation,
  type Review,
  type SavedGig,
  type SavedSearchAlert,
  type WorkMode,
} from './types/instantgig';
import { Navbar, type NavTab } from './components/Navbar';
import { TicketCard } from './components/TicketCard';
import { AvailabilitySlotCard } from './components/AvailabilitySlotCard';
import { AuthOnboardingModal } from './components/AuthOnboardingModal';
import { GigDetailModal } from './components/GigDetailModal';
import { PostGigModal } from './components/PostGigModal';
import { PublishSlotModal } from './components/PublishSlotModal';
import { ReviewModal } from './components/ReviewModal';
import { ProfileInspectModal } from './components/ProfileInspectModal';
import { SkillAssessmentModal } from './components/SkillAssessmentModal';
import { WorkerDashboard } from './components/WorkerDashboard';
import { EmployerDashboard } from './components/EmployerDashboard';
import { ProfileView } from './components/ProfileView';
import { HowItWorksSection } from './components/HowItWorksSection';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('browse');
  const [browseMode, setBrowseMode] = useState<'tickets' | 'slots'>('tickets');

  // Auth & Profile state
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<Profile | null>(null);
  const [userEmail, setUserEmail] = useState('');
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [previewRole, setPreviewRole] = useState<AccountType>('worker');
  const [switchingRole, setSwitchingRole] = useState(false);

  // Modals
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authPreferredRole, setAuthPreferredRole] = useState<AccountType>('worker');
  const [inspectedGig, setInspectedGig] = useState<Gig | null>(null);
  const [postGigOpen, setPostGigOpen] = useState(false);
  const [publishSlotOpen, setPublishSlotOpen] = useState(false);
  const [skillQuizOpen, setSkillQuizOpen] = useState(false);
  const [reviewTargetApp, setReviewTargetApp] = useState<Application | null>(null);
  const [inspectedProfileId, setInspectedProfileId] = useState<string | null>(null);
  const [bookingSlotId, setBookingSlotId] = useState<string | null>(null);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Live Firestore collections
  const [liveOpenGigs, setLiveOpenGigs] = useState<Gig[]>([]);
  const [availableSlots, setAvailableSlots] = useState<AvailabilitySlot[]>([]);
  const [employerGigs, setEmployerGigs] = useState<Gig[]>([]);
  const [workerApplications, setWorkerApplications] = useState<Application[]>([]);
  const [workerAssignedGigs, setWorkerAssignedGigs] = useState<Gig[]>([]);
  const [workerSlots, setWorkerSlots] = useState<AvailabilitySlot[]>([]);
  const [employerApplications, setEmployerApplications] = useState<Application[]>([]);
  const [savedGigs, setSavedGigs] = useState<SavedGig[]>([]);
  const [savedSearches, setSavedSearches] = useState<SavedSearchAlert[]>([]);
  const [myReviews, setMyReviews] = useState<Review[]>([]);
  const [myRecommendations, setMyRecommendations] = useState<Recommendation[]>([]);
  const [localSavedShowcaseIds, setLocalSavedShowcaseIds] = useState<string[]>([]);

  // Discovery Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [workModeFilter, setWorkModeFilter] = useState<'all' | WorkMode>('all');
  const [budgetFilter, setBudgetFilter] = useState<'all' | BudgetType>('all');
  const [durationFilter, setDurationFilter] = useState<'all' | DurationUnit>('all');
  const [maxDurationDaysFilter, setMaxDurationDaysFilter] = useState<number | undefined>(
    undefined
  );
  const [categoryFilter, setCategoryFilter] = useState<string>('All Categories');
  const [studentModeOnly, setStudentModeOnly] = useState(false);
  const [savingAlert, setSavingAlert] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3600);
  };

  const activeRole: AccountType = userProfile?.accountType || previewRole;

  // Load auth state & user profile
  const loadCurrentProfile = async (user: User) => {
    const [account, profile] = await Promise.all([
      fetchUserAccount(user.uid),
      fetchProfile(user.uid),
    ]);
    if (account && profile) {
      setUserProfile(profile);
      setUserEmail(account.email);
      setPreviewRole(profile.accountType);
      setNeedsOnboarding(false);
    } else {
      setUserProfile(null);
      setUserEmail(user.email || '');
      setNeedsOnboarding(true);
      setAuthModalOpen(true);
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await loadCurrentProfile(user);
      } else {
        setUserProfile(null);
        setUserEmail('');
        setNeedsOnboarding(false);
        setWorkerApplications([]);
        setWorkerAssignedGigs([]);
        setWorkerSlots([]);
        setEmployerApplications([]);
        setEmployerGigs([]);
        setSavedGigs([]);
        setSavedSearches([]);
        setMyReviews([]);
        setMyRecommendations([]);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Public Open Gigs & Instant-Book Slots subscriptions
  useEffect(() => {
    const unsubGigs = subscribeToOpenGigs((gigs) => {
      setLiveOpenGigs(gigs);
    });
    const unsubSlots = subscribeToAvailableSlots((slots) => {
      setAvailableSlots(slots);
    });
    return () => {
      unsubGigs();
      unsubSlots();
    };
  }, []);

  // Role-scoped Firestore subscriptions
  useEffect(() => {
    if (!authReady || !userProfile) return;

    const unsubs: (() => void)[] = [];

    unsubs.push(
      subscribeToUserReviews(userProfile.userId, (reviews) => {
        setMyReviews(reviews);
      })
    );

    unsubs.push(
      subscribeToSavedSearches(userProfile.userId, (alerts) => {
        setSavedSearches(alerts);
      })
    );

    if (userProfile.accountType === 'worker') {
      unsubs.push(
        subscribeToWorkerRecommendations(userProfile.userId, (recs) => {
          setMyRecommendations(recs);
        })
      );
      unsubs.push(
        subscribeToWorkerApplications(userProfile.userId, (apps) => {
          setWorkerApplications(apps);
        })
      );
      unsubs.push(
        subscribeToWorkerAssignedGigs(userProfile.userId, (gigs) => {
          setWorkerAssignedGigs(gigs);
        })
      );
      unsubs.push(
        subscribeToWorkerSlots(userProfile.userId, (slots) => {
          setWorkerSlots(slots);
        })
      );
      unsubs.push(
        subscribeToSavedGigs(userProfile.userId, (saved) => {
          setSavedGigs(saved);
        })
      );
    } else {
      unsubs.push(
        subscribeToEmployerGigs(userProfile.userId, (gigs) => {
          setEmployerGigs(gigs);
        })
      );
      unsubs.push(
        subscribeToEmployerApplications(userProfile.userId, (apps) => {
          setEmployerApplications(apps);
        })
      );
    }

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, userProfile]);

  const allMarketplaceGigs = useMemo(() => {
    return [...liveOpenGigs, ...SHOWCASE_GIGS];
  }, [liveOpenGigs]);

  const allAvailabilitySlots = useMemo(() => {
    return [...availableSlots, ...SHOWCASE_AVAILABILITY_SLOTS];
  }, [availableSlots]);

  const filteredGigs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allMarketplaceGigs.filter((gig) => {
      if (workModeFilter !== 'all' && gig.workMode !== workModeFilter) return false;
      if (budgetFilter !== 'all' && gig.budgetType !== budgetFilter) return false;
      if (durationFilter !== 'all' && gig.durationUnit !== durationFilter) return false;
      if (maxDurationDaysFilter) {
        const days =
          gig.durationUnit === 'hours'
            ? Math.max(1, Math.ceil(gig.durationValue / 24))
            : gig.durationUnit === 'days'
              ? gig.durationValue
              : gig.durationValue * 7;
        if (days > maxDurationDaysFilter) return false;
      }
      if (studentModeOnly && !gig.studentFriendly) return false;
      if (categoryFilter !== 'All Categories' && gig.category !== categoryFilter) {
        return false;
      }
      if (q) {
        const haystack = [
          gig.title,
          gig.companyName,
          gig.category,
          gig.location,
          gig.ticketCode,
          ...gig.skills,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    allMarketplaceGigs,
    searchQuery,
    workModeFilter,
    budgetFilter,
    durationFilter,
    maxDurationDaysFilter,
    studentModeOnly,
    categoryFilter,
  ]);

  const filteredSlots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allAvailabilitySlots.filter((slot) => {
      if (workModeFilter !== 'all' && slot.workMode !== workModeFilter) return false;
      if (studentModeOnly && !slot.studentFriendly) return false;
      if (q) {
        const haystack = [
          slot.title,
          slot.workerName,
          slot.workerHeadline,
          slot.location,
          ...slot.workerSkills,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [allAvailabilitySlots, searchQuery, workModeFilter, studentModeOnly]);

  const savedGigIdsSet = useMemo(() => {
    const ids = new Set<string>(localSavedShowcaseIds);
    for (const s of savedGigs) {
      ids.add(s.gigId);
    }
    return ids;
  }, [savedGigs, localSavedShowcaseIds]);

  const applicationsByGigId = useMemo(() => {
    const map: Record<string, Application> = {};
    for (const app of workerApplications) {
      map[app.gigId] = app;
    }
    return map;
  }, [workerApplications]);

  // "Worked together before" lookup by workerId for Employer
  const pastCompletedByWorkerId = useMemo(() => {
    const map: Record<string, Application> = {};
    for (const app of employerApplications) {
      if (app.status === 'completed' && !map[app.workerId]) {
        map[app.workerId] = app;
      }
    }
    return map;
  }, [employerApplications]);

  // Active job alert summary
  const activeAlertMatches = useMemo(() => {
    return savedSearches
      .filter((a) => a.notifyEnabled)
      .map((alert) => ({
        alert,
        count: allMarketplaceGigs.filter((g) => gigMatchesSavedSearch(g, alert)).length,
      }))
      .filter((item) => item.count > 0);
  }, [savedSearches, allMarketplaceGigs]);

  const openAuthModal = (role: AccountType) => {
    setAuthPreferredRole(role);
    setAuthModalOpen(true);
  };

  const handleToggleTopRole = async (nextRole: AccountType) => {
    if (nextRole === activeRole) return;
    setPreviewRole(nextRole);

    if (!userProfile || !firebaseUser) {
      if (nextRole === 'employer') {
        setBrowseMode('slots');
      } else {
        setBrowseMode('tickets');
      }
      showToast(
        nextRole === 'employer'
          ? 'Previewing Employer track. Sign in to post tickets or instant-book talent.'
          : 'Previewing Worker track. Sign in to apply or publish time slots.'
      );
      return;
    }

    setSwitchingRole(true);
    try {
      await switchAccountTrack(userProfile.userId, nextRole);
      await loadCurrentProfile(firebaseUser);
      showToast(
        nextRole === 'employer'
          ? 'Switched to Employer mode.'
          : 'Switched to Worker mode.'
      );
    } finally {
      setSwitchingRole(false);
    }
  };

  const handlePrimaryTopBarAction = () => {
    if (!userProfile) {
      openAuthModal(previewRole);
    } else if (userProfile.accountType === 'employer') {
      setPostGigOpen(true);
    } else {
      setActiveTab('browse');
      setBrowseMode('tickets');
      setTimeout(() => {
        document.getElementById('ticket-board')?.scrollIntoView({ behavior: 'smooth' });
      }, 50);
    }
  };

  const handleToggleSaveGig = async (gig: Gig) => {
    if (gig.isShowcaseOnly) {
      setLocalSavedShowcaseIds((prev) =>
        prev.includes(gig.id) ? prev.filter((id) => id !== gig.id) : [...prev, gig.id]
      );
      return;
    }

    if (!userProfile) {
      openAuthModal('worker');
      return;
    }

    if (userProfile.accountType !== 'worker') {
      showToast('Toggle to Worker mode at the top to save gigs to your tracker.');
      return;
    }

    const currentlySaved = savedGigIdsSet.has(gig.id);
    await toggleSavedGig(userProfile.userId, gig, currentlySaved);
    showToast(currentlySaved ? 'Removed from saved gigs.' : 'Saved gig ticket.');
  };

  const handleBookSlot = async (slot: AvailabilitySlot) => {
    if (!userProfile) {
      openAuthModal('employer');
      showToast('Sign in as an Employer to instant-book this time slot.');
      return;
    }

    if (userProfile.accountType !== 'employer') {
      showToast('Toggle to Employer mode at the top to instant-book a worker slot.');
      return;
    }

    if (slot.workerId === userProfile.userId) {
      showToast('You cannot instant-book your own availability slot.');
      return;
    }

    setBookingSlotId(slot.id);
    try {
      await bookAvailabilitySlot(slot, userProfile);
      showToast('Slot booked! Funds held in escrow and arrival code generated.');
      setActiveTab('dashboard');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to book slot.');
    } finally {
      setBookingSlotId(null);
    }
  };

  const handleRebookFromProfileModal = async (pastApp: Application) => {
    if (!userProfile || userProfile.accountType !== 'employer') return;
    const sourceGig = employerGigs.find((g) => g.id === pastApp.gigId);
    await rebookCompletedApplication(pastApp, sourceGig, userProfile);
    showToast('Worker rebooked! Funds held in escrow and arrival code generated.');
    setActiveTab('dashboard');
  };

  const handleSaveCurrentSearch = async (presetRemoteDesign = false) => {
    if (!userProfile) {
      openAuthModal('worker');
      showToast('Sign in to save searches and enable job alerts.');
      return;
    }

    const workMode = presetRemoteDesign ? 'remote' : workModeFilter;
    const category = presetRemoteDesign ? 'Design & Creative' : categoryFilter;
    const maxDurationDays = presetRemoteDesign ? 6 : maxDurationDaysFilter;
    const durationUnit = presetRemoteDesign ? 'all' : durationFilter;
    const query = presetRemoteDesign ? '' : searchQuery.trim();
    const studentOnly = presetRemoteDesign ? false : studentModeOnly;

    const parts: string[] = [];
    if (workMode !== 'all') parts.push(workMode);
    if (category !== 'All Categories') parts.push(category);
    if (query) parts.push(`"${query}"`);
    if (maxDurationDays) parts.push(`under ${maxDurationDays === 6 ? '1 week' : `${maxDurationDays}d`}`);
    else if (durationUnit !== 'all') parts.push(durationUnit);
    if (studentOnly) parts.push('Student fit');

    const label = presetRemoteDesign
      ? 'Remote design gigs under 1 week'
      : parts.length > 0
        ? parts.join(' · ')
        : 'All open short-term gigs';

    if (presetRemoteDesign) {
      setWorkModeFilter('remote');
      setCategoryFilter('Design & Creative');
      setMaxDurationDaysFilter(6);
      setDurationFilter('all');
      setBrowseMode('tickets');
    }

    setSavingAlert(true);
    try {
      await createSavedSearchAlert({
        userId: userProfile.userId,
        label,
        query: query || undefined,
        category,
        workMode,
        durationUnit,
        maxDurationDays,
        studentOnly,
      });
      showToast(`Job alert saved: "${label}"`);
    } finally {
      setSavingAlert(false);
    }
  };

  const handleApplySavedSearch = (alert: SavedSearchAlert) => {
    setSearchQuery(alert.query || '');
    setCategoryFilter(alert.category || 'All Categories');
    setWorkModeFilter(alert.workMode || 'all');
    setDurationFilter(alert.durationUnit || 'all');
    setMaxDurationDaysFilter(alert.maxDurationDays);
    setStudentModeOnly(Boolean(alert.studentOnly));
    setBrowseMode('tickets');
    setActiveTab('browse');
    setTimeout(() => {
      document.getElementById('ticket-board')?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveTab('browse');
    showToast('Signed out.');
  };

  const clearFilters = () => {
    setSearchQuery('');
    setWorkModeFilter('all');
    setBudgetFilter('all');
    setDurationFilter('all');
    setMaxDurationDaysFilter(undefined);
    setCategoryFilter('All Categories');
    setStudentModeOnly(false);
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    workModeFilter !== 'all' ||
    budgetFilter !== 'all' ||
    durationFilter !== 'all' ||
    Boolean(maxDurationDaysFilter) ||
    categoryFilter !== 'All Categories' ||
    studentModeOnly;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9FE] text-slate-900">
      <Navbar
        activeTab={activeTab}
        onNavigate={setActiveTab}
        isSignedIn={Boolean(userProfile)}
        accountType={userProfile?.accountType}
        onPrimaryAction={handlePrimaryTopBarAction}
      />

      {/* Top Workspace Toggle Bar (Worker/Employer Track + Student Mode) */}
      <div className="bg-white border-b border-violet-100">
        <div className="max-w-[1200px] mx-auto px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-slate-500 hidden sm:inline">
              Account Mode
            </span>
            <div
              role="group"
              aria-label="Worker or Employer toggle"
              className="inline-flex items-center gap-1 p-1 bg-violet-50 border border-violet-200 rounded-lg"
            >
              <button
                type="button"
                disabled={switchingRole}
                onClick={() => handleToggleTopRole('worker')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  activeRole === 'worker'
                    ? 'bg-[#6D28D9] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#1E1B4B]'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                Worker
              </button>
              <button
                type="button"
                disabled={switchingRole}
                onClick={() => handleToggleTopRole('employer')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  activeRole === 'employer'
                    ? 'bg-[#FACC15] text-[#1E1B4B] shadow-xs'
                    : 'text-slate-600 hover:text-[#1E1B4B]'
                }`}
              >
                <Briefcase className="w-3.5 h-3.5" />
                Employer
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setStudentModeOnly((prev) => !prev)}
              aria-pressed={studentModeOnly}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                studentModeOnly
                  ? 'bg-[#FEF08A] border-[#EAB308] text-[#1E1B4B]'
                  : 'bg-white border-slate-200 text-slate-600 hover:border-violet-300 hover:text-[#6D28D9]'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5 text-[#6D28D9]" />
              Student Mode: {studentModeOnly ? 'Class-Schedule Fit On' : 'All Schedules'}
            </button>

            {userProfile?.studentVerified && (
              <span className="hidden md:inline-flex items-center gap-1 text-xs font-medium text-[#6D28D9]">
                Verified Student{userProfile.universityName ? ` · ${userProfile.universityName}` : ''}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-[#1E1B4B] text-[#FEF08A] border border-[#6D28D9] text-xs font-medium px-4 py-2.5 rounded-lg shadow-lg"
        >
          {toastMessage}
        </div>
      )}

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-6 py-8 space-y-12">
        {activeTab === 'browse' && (
          <>
            {/* Live Job Alert Match Banner */}
            {activeAlertMatches.length > 0 && (
              <div className="bg-[#FEF08A]/70 border border-amber-300 rounded-xl px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs text-[#1E1B4B]">
                  <Bell className="w-4 h-4 text-[#6D28D9] shrink-0" />
                  <span>
                    <strong>Job Alert Match:</strong>{' '}
                    <span className="font-mono font-semibold tabular-nums">
                      {activeAlertMatches[0].count}
                    </span>{' '}
                    open {activeAlertMatches[0].count === 1 ? 'gig matches' : 'gigs match'} “
                    {activeAlertMatches[0].alert.label}”
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleApplySavedSearch(activeAlertMatches[0].alert)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Apply Alert Filter
                </button>
              </div>
            )}

            {/* Hero 2-Column Split */}
            <section className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                <div className="lg:col-span-6 bg-white border border-violet-200/80 rounded-xl p-8 flex flex-col justify-between">
                  <div>
                    <p className="inline-block px-2.5 py-1 rounded bg-[#FEF08A] text-[#1E1B4B] text-xs font-mono font-semibold mb-4">
                      Short-Term Work · Hours to Two Weeks
                    </p>
                    <h1 className="text-4xl lg:text-[42px] font-bold font-display text-[#1E1B4B] leading-[1.12] tracking-tight text-balance mb-4">
                      Hire skilled help or pick up work today.
                    </h1>
                    <p className="text-base text-slate-600 leading-relaxed max-w-xl mb-8">
                      Book verified talent from open time slots or dispatch 30-second job tickets with escrow-lite protection, arrival code check-in, skill badges, and 1-tap rebooking.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {userProfile ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            userProfile.accountType === 'employer'
                              ? setPostGigOpen(true)
                              : setActiveTab('dashboard')
                          }
                          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg transition-colors cursor-pointer"
                        >
                          {userProfile.accountType === 'employer'
                            ? 'Post a gig'
                            : 'Open My Dashboard'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            userProfile.accountType === 'employer'
                              ? setBrowseMode('slots')
                              : setPublishSlotOpen(true)
                          }
                          className="px-4 py-2.5 text-sm font-semibold text-[#1E1B4B] bg-[#FACC15] hover:bg-[#FDE047] rounded-lg transition-colors cursor-pointer"
                        >
                          {userProfile.accountType === 'employer'
                            ? 'Instant-Book Talent'
                            : '+ Post Availability Slot'}
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => openAuthModal('worker')}
                          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg transition-colors cursor-pointer"
                        >
                          Join as Worker
                        </button>
                        <button
                          type="button"
                          onClick={() => openAuthModal('employer')}
                          className="px-4 py-2.5 text-sm font-semibold text-[#1E1B4B] bg-[#FACC15] hover:bg-[#FDE047] rounded-lg transition-colors cursor-pointer"
                        >
                          Hire or Instant-Book
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-6 relative rounded-xl overflow-hidden border border-violet-200/80 min-h-[280px]">
                  <img
                    src={HERO_WORKSPACE_IMG}
                    alt="Team reviewing project schedule and short-term gig deliverables"
                    referrerPolicy="no-referrer"
                    className="w-full lg:h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1E1B4B]/90 via-[#1E1B4B]/30 to-transparent flex flex-col justify-end p-6 text-white">
                    <div className="text-xs font-mono text-[#FEF08A]">
                      Instant-Book Slots · Verified Badges · Escrow-Lite
                    </div>
                    <div className="text-base font-semibold font-display mt-0.5">
                      Zero multi-week interview loops. Book, check in, release escrow, and rebook in one tap.
                    </div>
                  </div>
                </div>
              </div>

              {/* Full-width 4-Column KPI Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">Ticket Dispatch</div>
                  <div className="text-xl font-mono font-semibold text-[#1E1B4B] tabular-nums mt-1">
                    30 sec Templates
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">Direct Booking</div>
                  <div className="text-xl font-mono font-semibold text-[#6D28D9] tabular-nums mt-1">
                    Instant-Book Slots
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">Skill Proof</div>
                  <div className="text-xl font-mono font-semibold text-[#1E1B4B] tabular-nums mt-1">
                    Verified Badges
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">Payment Trust</div>
                  <div className="text-xl font-mono font-semibold text-emerald-700 tabular-nums mt-1">
                    Escrow-Lite Held
                  </div>
                </div>
              </div>
            </section>

            {/* Discovery Toolbar & Board */}
            <section id="ticket-board" className="space-y-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold font-display text-[#1E1B4B]">
                    {browseMode === 'tickets'
                      ? 'Open Job Tickets'
                      : 'Instant-Book Worker Availability'}
                  </h2>
                  <p className="text-sm text-slate-600 mt-0.5">
                    {browseMode === 'tickets'
                      ? `${filteredGigs.length} ${filteredGigs.length === 1 ? 'ticket' : 'tickets'} ready for immediate pickup${liveOpenGigs.length > 0 ? ` · ${liveOpenGigs.length} live postings` : ''}`
                      : `${filteredSlots.length} open time slots you can book directly without waiting`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {/* Segmented Board Mode Toggle */}
                  <div className="inline-flex items-center gap-1 p-1 bg-violet-50 border border-violet-200 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setBrowseMode('tickets')}
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        browseMode === 'tickets'
                          ? 'bg-[#6D28D9] text-white'
                          : 'text-slate-600 hover:text-[#1E1B4B]'
                      }`}
                    >
                      Open Tickets ({filteredGigs.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setBrowseMode('slots')}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        browseMode === 'slots'
                          ? 'bg-[#FACC15] text-[#1E1B4B]'
                          : 'text-slate-600 hover:text-[#1E1B4B]'
                      }`}
                    >
                      <Zap className="w-3.5 h-3.5" />
                      Instant-Book Slots ({filteredSlots.length})
                    </button>
                  </div>

                  {userProfile?.accountType === 'employer' && (
                    <button
                      type="button"
                      onClick={() => setPostGigOpen(true)}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#1E1B4B] hover:bg-[#6D28D9] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      + Post a gig
                    </button>
                  )}

                  {userProfile?.accountType === 'worker' && (
                    <button
                      type="button"
                      onClick={() => setPublishSlotOpen(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#1E1B4B] bg-[#FACC15] hover:bg-[#FDE047] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <CalendarClock className="w-3.5 h-3.5" />
                      + Publish Slot
                    </button>
                  )}
                </div>
              </div>

              {/* Search, Segmented Filters & Save Search Alert */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-6 relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={
                        browseMode === 'tickets'
                          ? 'Search gig title, skill, company, or city...'
                          : 'Search worker name, skill, slot deliverable, or city...'
                      }
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
                    />
                  </div>

                  <div className="md:col-span-3">
                    <select
                      aria-label="Filter by category"
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      disabled={browseMode === 'slots'}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#6D28D9] disabled:opacity-50"
                    >
                      {GIG_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-3">
                    <select
                      aria-label="Filter by duration"
                      value={durationFilter}
                      onChange={(e) => {
                        setMaxDurationDaysFilter(undefined);
                        setDurationFilter(e.target.value as 'all' | DurationUnit);
                      }}
                      disabled={browseMode === 'slots'}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#6D28D9] disabled:opacity-50"
                    >
                      <option value="all">
                        {maxDurationDaysFilter
                          ? `Under ${maxDurationDaysFilter === 6 ? '1 Week' : `${maxDurationDaysFilter} Days`}`
                          : 'Any Duration'}
                      </option>
                      <option value="hours">Same-Day (Hours)</option>
                      <option value="days">Multi-Day (Days)</option>
                      <option value="weeks">Short Sprint (Weeks)</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <div className="flex flex-wrap items-center gap-3">
                    {/* Work mode segmented filter */}
                    <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                      {(
                        [
                          { id: 'all', label: 'All Modes' },
                          { id: 'remote', label: 'Remote' },
                          { id: 'hybrid', label: 'Hybrid' },
                          { id: 'on-site', label: 'On-site' },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setWorkModeFilter(m.id)}
                          className={`px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                            workModeFilter === m.id
                              ? 'bg-white text-[#1E1B4B] shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>

                    {browseMode === 'tickets' && (
                      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                        {(
                          [
                            { id: 'all', label: 'All Pay' },
                            { id: 'fixed', label: 'Fixed' },
                            { id: 'hourly', label: 'Hourly' },
                          ] as const
                        ).map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => setBudgetFilter(b.id)}
                            className={`px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                              budgetFilter === b.id
                                ? 'bg-white text-[#1E1B4B] shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {b.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {browseMode === 'tickets' && (
                      <>
                        {!hasActiveFilters && (
                          <button
                            type="button"
                            disabled={savingAlert}
                            onClick={() => handleSaveCurrentSearch(true)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1E1B4B] bg-[#FEF08A] hover:bg-[#FDE047] rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-60"
                          >
                            <BellPlus className="w-3.5 h-3.5 text-[#6D28D9]" />
                            Notify me: Remote design &lt; 1 week
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={savingAlert}
                          onClick={() => handleSaveCurrentSearch(false)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#6D28D9] bg-violet-50 hover:bg-violet-100 rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-60"
                        >
                          <BellPlus className="w-3.5 h-3.5" />
                          Save Search & Alert
                        </button>
                      </>
                    )}

                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6D28D9] hover:underline cursor-pointer"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        Reset Filters
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline Saved Search Chips Row */}
                {savedSearches.length > 0 && browseMode === 'tickets' && (
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-slate-500 flex items-center gap-1">
                      <Bell className="w-3.5 h-3.5 text-[#6D28D9]" />
                      Your Alerts:
                    </span>
                    {savedSearches.map((alert) => {
                      const matches = allMarketplaceGigs.filter((g) =>
                        gigMatchesSavedSearch(g, alert)
                      ).length;
                      return (
                        <div
                          key={alert.id}
                          className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg border border-violet-200 bg-violet-50/60 text-xs"
                        >
                          <button
                            type="button"
                            onClick={() => handleApplySavedSearch(alert)}
                            className="font-semibold text-[#1E1B4B] hover:text-[#6D28D9] cursor-pointer"
                          >
                            {alert.label}{' '}
                            <span className="font-mono text-[#6D28D9] tabular-nums">
                              ({matches})
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteSavedSearchAlert(alert.id)}
                            aria-label={`Remove ${alert.label}`}
                            className="p-0.5 text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Board Grid */}
              {browseMode === 'tickets' ? (
                filteredGigs.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
                    <h3 className="text-base font-semibold text-[#1E1B4B]">
                      No matching job tickets
                    </h3>
                    <p className="text-sm text-slate-500 mt-1">
                      Try clearing one of your work mode, student schedule, or keyword filters.
                    </p>
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#6D28D9] rounded-lg cursor-pointer"
                    >
                      Clear All Filters
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {filteredGigs.map((gig) => (
                      <TicketCard
                        key={gig.id}
                        gig={gig}
                        isSaved={savedGigIdsSet.has(gig.id)}
                        existingApplicationStatus={applicationsByGigId[gig.id]?.status}
                        onInspect={(g) => setInspectedGig(g)}
                        onToggleSave={handleToggleSaveGig}
                        onInspectEmployer={(empId) => setInspectedProfileId(empId)}
                      />
                    ))}
                  </div>
                )
              ) : filteredSlots.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
                  <h3 className="text-base font-semibold text-[#1E1B4B]">
                    No matching instant-book slots
                  </h3>
                  <p className="text-sm text-slate-500 mt-1">
                    Try resetting filters, or publish your own open availability slot as a worker.
                  </p>
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#6D28D9] rounded-lg cursor-pointer"
                  >
                    Clear All Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {filteredSlots.map((slot) => (
                    <AvailabilitySlotCard
                      key={slot.id}
                      slot={slot}
                      canBook={userProfile?.accountType === 'employer'}
                      isBooking={bookingSlotId === slot.id}
                      workedTogetherBefore={Boolean(
                        pastCompletedByWorkerId[slot.workerId]
                      )}
                      onBookSlot={handleBookSlot}
                      onInspectWorker={(wId) => setInspectedProfileId(wId)}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {activeTab === 'how' && (
          <HowItWorksSection
            onJoinAsEmployer={() =>
              userProfile ? setActiveTab('dashboard') : openAuthModal('employer')
            }
            onJoinAsWorker={() =>
              userProfile ? setActiveTab('browse') : openAuthModal('worker')
            }
          />
        )}

        {activeTab === 'dashboard' && (
          <>
            {!userProfile ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto">
                <h1 className="text-xl font-bold font-display text-[#1E1B4B]">
                  Sign in to access your workspace
                </h1>
                <p className="text-sm text-slate-600 mt-2 mb-6">
                  Workers check in on-site, publish instant-book slots, earn verified skill badges, and track saved job alerts; Employers post template tickets, hold escrow, and rebook past workers in one tap.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => openAuthModal('worker')}
                    className="px-4 py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg cursor-pointer"
                  >
                    Sign In as Worker
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuthModal('employer')}
                    className="px-4 py-2.5 text-sm font-semibold text-[#1E1B4B] bg-[#FACC15] hover:bg-[#FDE047] rounded-lg cursor-pointer"
                  >
                    Sign In as Employer
                  </button>
                </div>
              </div>
            ) : userProfile.accountType === 'employer' ? (
              <EmployerDashboard
                employerProfile={userProfile}
                gigs={employerGigs}
                applications={employerApplications}
                myReviews={myReviews}
                onOpenPostGig={() => setPostGigOpen(true)}
                onInspectWorker={(wId) => setInspectedProfileId(wId)}
                onOpenReviewModal={(app) => setReviewTargetApp(app)}
                onRebookSuccess={() =>
                  showToast(
                    'Worker rebooked! Funds held in escrow and arrival code generated.'
                  )
                }
              />
            ) : (
              <WorkerDashboard
                profile={userProfile}
                applications={workerApplications}
                assignedGigs={workerAssignedGigs}
                workerSlots={workerSlots}
                savedSearches={savedSearches}
                allMarketplaceGigs={allMarketplaceGigs}
                myReviews={myReviews}
                onFindGig={() => {
                  setActiveTab('browse');
                  setBrowseMode('tickets');
                }}
                onOpenPublishSlot={() => setPublishSlotOpen(true)}
                onOpenSkillQuiz={() => setSkillQuizOpen(true)}
                onApplySavedSearch={handleApplySavedSearch}
                onToggleSavedSearch={(alert) =>
                  toggleSavedSearchAlert(alert.id, !alert.notifyEnabled)
                }
                onDeleteSavedSearch={(id) => deleteSavedSearchAlert(id)}
                onInspectEmployer={(eId) => setInspectedProfileId(eId)}
                onOpenReviewModal={(app) => setReviewTargetApp(app)}
              />
            )}
          </>
        )}

        {activeTab === 'saved' && (
          <section className="space-y-6">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold font-display text-[#1E1B4B]">
                  Saved Job Tickets
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  Bookmark short-term gigs to compare compensation and apply when ready.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('browse')}
                className="px-4 py-2 text-sm font-semibold text-[#1E1B4B] bg-white border border-slate-200 hover:border-violet-300 rounded-lg cursor-pointer"
              >
                Back to Board
              </button>
            </div>

            {savedGigIdsSet.size === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
                <h3 className="text-base font-semibold text-[#1E1B4B]">
                  No saved gigs yet
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  Click the bookmark icon on any job ticket to save it here.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('browse')}
                  className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-[#6D28D9] rounded-lg cursor-pointer"
                >
                  Browse Open Tickets
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {allMarketplaceGigs
                  .filter((g) => savedGigIdsSet.has(g.id))
                  .map((gig) => (
                    <TicketCard
                      key={gig.id}
                      gig={gig}
                      isSaved={true}
                      existingApplicationStatus={applicationsByGigId[gig.id]?.status}
                      onInspect={(g) => setInspectedGig(g)}
                      onToggleSave={handleToggleSaveGig}
                      onInspectEmployer={(empId) => setInspectedProfileId(empId)}
                    />
                  ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'profile' && (
          <>
            {!userProfile ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto">
                <h1 className="text-xl font-bold font-display text-[#1E1B4B]">
                  Create your lean InstantGig profile
                </h1>
                <p className="text-sm text-slate-600 mt-2 mb-6">
                  Show only what matters for fast hiring: photo, education, student timetable status, verified skill badges, and employer endorsements.
                </p>
                <button
                  type="button"
                  onClick={() => openAuthModal('worker')}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg cursor-pointer"
                >
                  Sign In with Google
                </button>
              </div>
            ) : (
              <ProfileView
                profile={userProfile}
                email={userEmail}
                reviews={myReviews}
                recommendations={myRecommendations}
                onOpenSkillQuiz={() => setSkillQuizOpen(true)}
                onSignOut={handleSignOut}
              />
            )}
          </>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-violet-100 bg-white mt-12">
        <div className="max-w-[1200px] mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span className="font-bold font-display text-sm text-[#1E1B4B]">
              InstantGig
            </span>
            <span aria-hidden="true">·</span>
            <span>Short-term hiring in hours, not months.</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveTab('browse')}
              className="hover:text-[#6D28D9] cursor-pointer"
            >
              Browse Gigs
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('how')}
              className="hover:text-[#6D28D9] cursor-pointer"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className="hover:text-[#6D28D9] cursor-pointer"
            >
              Dashboard
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <AuthOnboardingModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        firebaseUser={firebaseUser}
        needsOnboarding={needsOnboarding}
        initialRole={authPreferredRole}
        onCompleted={async () => {
          if (firebaseUser) {
            await loadCurrentProfile(firebaseUser);
          }
          setAuthModalOpen(false);
          setActiveTab('dashboard');
          showToast('Welcome to InstantGig.');
        }}
      />

      <GigDetailModal
        gig={inspectedGig}
        onClose={() => setInspectedGig(null)}
        currentUserProfile={userProfile}
        existingApplication={inspectedGig ? applicationsByGigId[inspectedGig.id] : undefined}
        isSaved={inspectedGig ? savedGigIdsSet.has(inspectedGig.id) : false}
        onToggleSave={handleToggleSaveGig}
        onRequireAuth={(role) => {
          setInspectedGig(null);
          openAuthModal(role);
        }}
        onInspectProfile={(uid) => setInspectedProfileId(uid)}
        onAppliedSuccess={() => {
          showToast('Application submitted! Track status in your dashboard.');
          setActiveTab('dashboard');
        }}
        onPublishedDemoSuccess={() => {
          showToast('Ticket published to the live marketplace board.');
          setActiveTab('dashboard');
        }}
      />

      <PostGigModal
        isOpen={postGigOpen}
        onClose={() => setPostGigOpen(false)}
        employerProfile={userProfile}
        onCreated={() => {
          showToast('Gig ticket is live with escrow-lite enabled.');
          setActiveTab('dashboard');
        }}
      />

      <PublishSlotModal
        isOpen={publishSlotOpen}
        onClose={() => setPublishSlotOpen(false)}
        workerProfile={userProfile}
        onCreated={() => {
          showToast('Instant-Book time slot published!');
          setActiveTab('dashboard');
        }}
      />

      <SkillAssessmentModal
        isOpen={skillQuizOpen}
        onClose={() => setSkillQuizOpen(false)}
        workerProfile={userProfile}
        onBadgeEarned={async (badge) => {
          if (firebaseUser) {
            await loadCurrentProfile(firebaseUser);
          }
          showToast(`Verified "${badge}" badge added to your profile!`);
        }}
      />

      <ReviewModal
        application={reviewTargetApp}
        reviewerProfile={userProfile}
        onClose={() => setReviewTargetApp(null)}
        onSubmitted={() => showToast('Verified review published.')}
      />

      <ProfileInspectModal
        userId={inspectedProfileId}
        currentUserProfile={userProfile}
        pastApplicationWithWorker={
          inspectedProfileId ? pastCompletedByWorkerId[inspectedProfileId] : undefined
        }
        onRebookWorker={handleRebookFromProfileModal}
        onClose={() => setInspectedProfileId(null)}
      />
    </div>
  );
}
