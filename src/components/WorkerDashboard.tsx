import React, { useMemo, useState } from 'react';
import {
  Award,
  BadgeCheck,
  Bell,
  BellOff,
  CalendarClock,
  CheckCircle2,
  KeyRound,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  cancelAvailabilitySlot,
  workerCheckInGig,
  workerCheckOutAndComplete,
} from '../services/firestoreService';
import {
  gigMatchesSavedSearch,
  type Application,
  type ApplicationStatus,
  type AvailabilitySlot,
  type Gig,
  type Profile,
  type Review,
  type SavedSearchAlert,
} from '../types/instantgig';

interface WorkerDashboardProps {
  profile: Profile;
  applications: Application[];
  assignedGigs: Gig[];
  workerSlots: AvailabilitySlot[];
  savedSearches: SavedSearchAlert[];
  allMarketplaceGigs: Gig[];
  myReviews: Review[];
  onFindGig: () => void;
  onOpenPublishSlot: () => void;
  onOpenSkillQuiz: () => void;
  onApplySavedSearch: (alert: SavedSearchAlert) => void;
  onToggleSavedSearch: (alert: SavedSearchAlert) => void;
  onDeleteSavedSearch: (searchId: string) => void;
  onInspectEmployer: (employerId: string) => void;
  onOpenReviewModal: (app: Application) => void;
}

const STATUS_STYLE: Record<
  ApplicationStatus,
  { label: string; badgeClass: string; rowBorderClass: string }
> = {
  applied: {
    label: 'Applied',
    badgeClass: 'bg-violet-50 text-violet-800 border-violet-200',
    rowBorderClass: 'bg-white border-slate-200',
  },
  under_review: {
    label: 'Under Review',
    badgeClass: 'bg-[#FEF08A] text-[#1E1B4B] border-amber-300',
    rowBorderClass: 'bg-amber-50/25 border-amber-200/80',
  },
  selected: {
    label: 'Selected',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300',
    rowBorderClass: 'bg-emerald-50/25 border-emerald-200',
  },
  rejected: {
    label: 'Rejected',
    badgeClass: 'bg-red-50 text-red-800 border-red-200',
    rowBorderClass: 'bg-red-50/15 border-red-200/70',
  },
  completed: {
    label: 'Completed',
    badgeClass: 'bg-[#6D28D9] text-white border-[#6D28D9]',
    rowBorderClass: 'bg-violet-50/30 border-violet-200',
  },
};

function getTimeGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

export const WorkerDashboard: React.FC<WorkerDashboardProps> = ({
  profile,
  applications,
  assignedGigs,
  workerSlots,
  savedSearches,
  allMarketplaceGigs,
  myReviews,
  onFindGig,
  onOpenPublishSlot,
  onOpenSkillQuiz,
  onApplySavedSearch,
  onToggleSavedSearch,
  onDeleteSavedSearch,
  onInspectEmployer,
  onOpenReviewModal,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | ApplicationStatus>('all');
  const [checkInInput, setCheckInInput] = useState('');
  const [checkInError, setCheckInError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const firstName = profile.displayName.split(' ')[0] || 'there';

  const assignedGigsMap = useMemo(() => {
    const map: Record<string, Gig> = {};
    for (const g of assignedGigs) {
      map[g.id] = g;
    }
    return map;
  }, [assignedGigs]);

  // Metrics
  const totalApps = applications.length;
  const selectedCount = applications.filter((a) => a.status === 'selected').length;
  const completedApps = applications.filter((a) => a.status === 'completed');
  const reliabilityText =
    myReviews.length > 0
      ? `${(myReviews.reduce((s, r) => s + r.rating, 0) / myReviews.length).toFixed(1)}★`
      : completedApps.length > 0
        ? '100%'
        : '98%';
  const earningsTotal = completedApps.reduce((sum, app) => {
    const g = assignedGigsMap[app.gigId];
    return sum + (g?.escrowAmount || app.proposedRate || 0);
  }, 0);

  // "Next up" pinned ticket logic
  const nextUpApp =
    applications.find((a) => a.status === 'selected') ||
    applications.find((a) => a.status === 'under_review') ||
    applications.find((a) => a.status === 'applied') ||
    null;

  const nextUpGig = nextUpApp ? assignedGigsMap[nextUpApp.gigId] : undefined;

  const filteredApps = applications.filter((app) =>
    statusFilter === 'all' ? true : app.status === statusFilter
  );

  const handleConfirmCheckIn = async (gig: Gig) => {
    setCheckInError('');
    if (
      gig.checkInCode &&
      checkInInput.trim() !== gig.checkInCode.trim()
    ) {
      setCheckInError(
        `Code mismatch. Ask ${gig.companyName} for the 4-digit arrival code (${gig.checkInCode}).`
      );
      return;
    }
    setBusyId(gig.id);
    try {
      await workerCheckInGig(gig.id);
      setCheckInInput('');
    } finally {
      setBusyId(null);
    }
  };

  const handleCheckOutComplete = async (gig: Gig, app: Application) => {
    setBusyId(gig.id);
    try {
      await workerCheckOutAndComplete(gig.id, app.id);
      onOpenReviewModal({ ...app, status: 'completed' });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="space-y-8">
      {/* 1. Personal Greeting + Single Clear Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-display text-[#1E1B4B] tracking-tight">
            {getTimeGreeting()}, {firstName}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {profile.studentVerified
              ? `Student Mode active${profile.universityName ? ` · ${profile.universityName}` : ''}`
              : profile.headline}
          </p>
        </div>

        <button
          type="button"
          onClick={onFindGig}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          Find a gig
        </button>
      </div>

      {/* 2. Four Scannable Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-3xl font-mono font-bold text-[#1E1B4B] tabular-nums">
            {totalApps}
          </div>
          <div className="text-xs font-medium text-slate-500 mt-1">Applications</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-3xl font-mono font-bold text-emerald-700 tabular-nums">
            {selectedCount}
          </div>
          <div className="text-xs font-medium text-slate-500 mt-1">Selected</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-3xl font-mono font-bold text-[#6D28D9] tabular-nums">
            {reliabilityText}
          </div>
          <div className="text-xs font-medium text-slate-500 mt-1">Reliability</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-3xl font-mono font-bold text-[#1E1B4B] tabular-nums">
            ${earningsTotal.toLocaleString()}
          </div>
          <div className="text-xs font-medium text-slate-500 mt-1">Earnings</div>
        </div>
      </div>

      {/* 3. "Next up" Pinned Ticket Card with Darker Border */}
      <div className="bg-white border-2 border-[#1E1B4B] rounded-xl overflow-hidden">
        <div className="px-5 py-2.5 bg-[#FACC15] text-[#1E1B4B] flex items-center justify-between text-xs font-semibold">
          <span>Next up</span>
          <span className="font-mono">
            {nextUpApp ? nextUpApp.ticketCode : 'No active gig pinned'}
          </span>
        </div>

        {!nextUpApp ? (
          <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold font-display text-[#1E1B4B]">
                Your next shift or sprint will pin here automatically
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Apply to an open ticket or publish an Instant-Book availability slot so employers can book you directly.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenPublishSlot}
              className="px-4 py-2 text-xs font-semibold text-[#1E1B4B] bg-[#FEF08A] hover:bg-[#FDE047] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              + Post Instant-Book Slot
            </button>
          </div>
        ) : (
          <div className="p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                  <span
                    className={`px-2.5 py-0.5 text-xs font-semibold border rounded-md ${
                      STATUS_STYLE[nextUpApp.status].badgeClass
                    }`}
                  >
                    {STATUS_STYLE[nextUpApp.status].label}
                  </span>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => onInspectEmployer(nextUpApp.employerId)}
                    className="font-medium text-slate-800 hover:text-[#6D28D9] hover:underline cursor-pointer"
                  >
                    {nextUpApp.companyName}
                  </button>
                  {nextUpGig?.startTimeLabel && (
                    <>
                      <span>·</span>
                      <span className="font-mono text-slate-700">
                        {nextUpGig.startTimeLabel}
                      </span>
                    </>
                  )}
                </div>
                <h2 className="text-xl font-bold font-display text-[#1E1B4B]">
                  {nextUpApp.gigTitle}
                </h2>
              </div>

              <div className="text-left sm:text-right shrink-0">
                <div className="text-lg font-mono font-bold text-[#1E1B4B] tabular-nums">
                  ${(nextUpGig?.escrowAmount || nextUpApp.proposedRate).toLocaleString()}
                </div>
                <div className="inline-flex items-center gap-1 text-xs font-medium text-[#6D28D9]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {nextUpGig?.escrowStatus === 'held'
                    ? 'Held in Escrow'
                    : nextUpGig?.escrowStatus === 'released'
                      ? 'Escrow Released'
                      : 'Escrow on Selection'}
                </div>
              </div>
            </div>

            {/* Check-in / Check-out Panel when Selected */}
            {nextUpApp.status === 'selected' && nextUpGig && (
              <div className="p-4 rounded-lg bg-violet-50/60 border border-violet-200 space-y-3">
                {!nextUpGig.checkedInAt ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1E1B4B]">
                        <KeyRound className="w-3.5 h-3.5 text-[#6D28D9]" />
                        On-Site Arrival Check-In
                      </div>
                      <p className="text-xs text-slate-600">
                        Enter the employer’s 4-digit arrival code to verify attendance
                        {nextUpGig.checkInCode ? ` (Code: ${nextUpGig.checkInCode})` : ''}.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <input
                        type="text"
                        maxLength={6}
                        value={checkInInput}
                        onChange={(e) => setCheckInInput(e.target.value)}
                        placeholder={nextUpGig.checkInCode || '4-digit code'}
                        className="w-28 px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#6D28D9]"
                      />
                      <button
                        type="button"
                        disabled={busyId === nextUpGig.id}
                        onClick={() => handleConfirmCheckIn(nextUpGig)}
                        className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-60"
                      >
                        {busyId === nextUpGig.id ? 'Checking In...' : 'Check In'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                      Checked in! When finished, check out to trigger completion, escrow release, and review.
                    </div>
                    <button
                      type="button"
                      disabled={busyId === nextUpGig.id}
                      onClick={() => handleCheckOutComplete(nextUpGig, nextUpApp)}
                      className="px-4 py-2 text-xs font-semibold text-[#1E1B4B] bg-[#FACC15] hover:bg-[#FDE047] rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-60"
                    >
                      {busyId === nextUpGig.id
                        ? 'Completing...'
                        : 'Check Out & Complete'}
                    </button>
                  </div>
                )}

                {checkInError && (
                  <p className="text-xs text-red-700 font-medium">{checkInError}</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4. Status-Coloured Application Rows */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-bold font-display text-[#1E1B4B]">
            Your Applications
          </h2>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit overflow-x-auto max-w-full">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'applied', label: 'Applied' },
                { id: 'under_review', label: 'Under Review' },
                { id: 'selected', label: 'Selected' },
                { id: 'rejected', label: 'Rejected' },
                { id: 'completed', label: 'Completed' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  statusFilter === tab.id
                    ? 'bg-white text-[#1E1B4B] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredApps.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
            <p className="text-sm text-slate-600">
              {applications.length === 0
                ? 'No applications submitted yet. Browse open tickets to apply in seconds.'
                : 'No applications in this status.'}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredApps.map((app) => {
              const style = STATUS_STYLE[app.status];
              const g = assignedGigsMap[app.gigId];
              return (
                <div
                  key={app.id}
                  className={`border rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${style.rowBorderClass}`}
                >
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                    <span
                      className={`px-2.5 py-1 text-xs font-semibold border rounded-md whitespace-nowrap shrink-0 ${style.badgeClass}`}
                    >
                      {style.label}
                    </span>

                    <div className="min-w-0">
                      <div className="font-semibold font-display text-sm text-[#1E1B4B] truncate">
                        {app.gigTitle}
                      </div>
                      <div className="text-xs text-slate-600 flex flex-wrap items-center gap-2 mt-0.5">
                        <span className="font-mono text-slate-500">{app.ticketCode}</span>
                        <span>·</span>
                        <button
                          type="button"
                          onClick={() => onInspectEmployer(app.employerId)}
                          className="hover:text-[#6D28D9] hover:underline cursor-pointer"
                        >
                          {app.companyName}
                        </button>
                        <span>·</span>
                        <span className="font-mono tabular-nums font-medium">
                          ${app.proposedRate.toLocaleString()}
                        </span>
                        {g?.escrowStatus && (
                          <>
                            <span>·</span>
                            <span className="text-[#6D28D9] font-medium">
                              Escrow {g.escrowStatus}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {app.status === 'completed' && !app.workerReviewed && (
                      <button
                        type="button"
                        onClick={() => onOpenReviewModal(app)}
                        className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg cursor-pointer"
                      >
                        Leave Review
                      </button>
                    )}
                    {app.status === 'completed' && app.workerReviewed && (
                      <span className="text-xs font-medium text-emerald-700">
                        Reviewed
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Instant-Book Availability Slots Section */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold font-display text-[#1E1B4B] flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-[#6D28D9]" />
              My Instant-Book Availability Slots
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Publish open windows so employers can book you directly with no waiting.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenPublishSlot}
            className="px-3.5 py-2 text-xs font-semibold text-[#1E1B4B] bg-[#FACC15] hover:bg-[#FDE047] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            + Publish Time Slot
          </button>
        </div>

        {workerSlots.filter((s) => s.status !== 'cancelled').length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-lg">
            You have no open instant-book slots yet. Publish a 3–8 hour window to get booked directly.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {workerSlots
              .filter((s) => s.status !== 'cancelled')
              .map((slot) => (
                <div
                  key={slot.id}
                  className="p-4 border border-slate-200 rounded-lg flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs mb-1">
                      <span
                        className={`px-2 py-0.5 font-semibold border rounded text-[11px] ${
                          slot.status === 'booked'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-amber-50 text-amber-900 border-amber-200'
                        }`}
                      >
                        {slot.status === 'booked' ? 'Booked' : 'Available'}
                      </span>
                      <span className="font-mono text-slate-600 tabular-nums">
                        {slot.slotDateLabel} · {slot.timeWindow}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {slot.title}
                    </div>
                    <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                      ${slot.hourlyRate}/hr · {slot.durationHours}h · {slot.workMode}
                    </div>
                  </div>

                  {slot.status === 'available' && (
                    <button
                      type="button"
                      onClick={() => cancelAvailabilitySlot(slot.id)}
                      aria-label="Remove slot"
                      className="p-2 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Saved Searches & Job Alerts + Skill Assessments Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold font-display text-[#1E1B4B] flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#6D28D9]" />
                Saved Searches & Job Alerts
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Get alerted when new short-term tickets match your filters.
              </p>
            </div>
            <button
              type="button"
              onClick={onFindGig}
              className="px-3 py-1.5 text-xs font-semibold text-[#6D28D9] bg-violet-50 hover:bg-violet-100 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              + Create Alert in Browse
            </button>
          </div>

          {savedSearches.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-lg">
              No saved searches yet. Set filters like “Remote design under 1 week” on the Browse board and click Save Search & Alert.
            </p>
          ) : (
            <div className="space-y-2.5">
              {savedSearches.map((alert) => {
                const matchCount = allMarketplaceGigs.filter((g) =>
                  gigMatchesSavedSearch(g, alert)
                ).length;

                return (
                  <div
                    key={alert.id}
                    className="p-3.5 border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#1E1B4B] truncate">
                        {alert.label}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                        {matchCount} matching {matchCount === 1 ? 'gig' : 'gigs'} ·{' '}
                        {alert.notifyEnabled ? 'Alerts ON' : 'Paused'}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onApplySavedSearch(alert)}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg cursor-pointer"
                      >
                        View Matches
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleSavedSearch(alert)}
                        title={alert.notifyEnabled ? 'Pause alerts' : 'Enable alerts'}
                        className="p-1.5 border border-slate-200 rounded-lg text-slate-600 hover:text-[#6D28D9] cursor-pointer"
                      >
                        {alert.notifyEnabled ? (
                          <Bell className="w-3.5 h-3.5" />
                        ) : (
                          <BellOff className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSavedSearch(alert.id)}
                        aria-label="Delete saved search"
                        className="p-1.5 border border-slate-200 rounded-lg text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Verified Skill Assessments Card */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold font-display text-[#1E1B4B] flex items-center gap-2">
                <Award className="w-4 h-4 text-[#6D28D9]" />
                Verified Skill Badges
              </h2>
              <span className="font-mono text-xs font-semibold text-[#6D28D9] tabular-nums">
                {(profile.verifiedSkills || []).length} earned
              </span>
            </div>
            <p className="text-xs text-slate-600">
              Take a 2-minute skill quiz to stand out in employer shortlists.
            </p>

            {(profile.verifiedSkills || []).length > 0 ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {(profile.verifiedSkills || []).map((badge) => (
                  <span
                    key={badge}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#1E1B4B] bg-violet-50 border border-violet-200 rounded-md"
                  >
                    <BadgeCheck className="w-3.5 h-3.5 text-[#6D28D9]" />
                    {badge}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-3 px-3 border border-dashed border-slate-200 rounded-lg">
                No verified badges yet. Pass 2/3 quiz questions to earn your first badge.
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenSkillQuiz}
            className="w-full py-2.5 px-4 text-xs font-semibold text-[#1E1B4B] bg-[#FACC15] hover:bg-[#FDE047] rounded-lg cursor-pointer"
          >
            Take a 2-Minute Skill Quiz
          </button>
        </div>
      </div>
    </section>
  );
};
