import React, { useMemo, useState } from 'react';
import { CheckCircle2, History, KeyRound, RefreshCw, ShieldCheck } from 'lucide-react';
import { SAMPLE_EMPLOYER_GIG_TEMPLATES } from '../data/showcaseData';
import {
  cancelGig,
  createGig,
  markGigAndApplicationCompleted,
  rebookCompletedApplication,
  selectApplicantForGig,
  updateApplicationStatus,
} from '../services/firestoreService';
import type {
  Application,
  ApplicationStatus,
  Gig,
  GigStatus,
  Profile,
  Review,
} from '../types/instantgig';

interface EmployerDashboardProps {
  employerProfile: Profile;
  gigs: Gig[];
  applications: Application[];
  myReviews: Review[];
  onOpenPostGig: () => void;
  onInspectWorker: (workerId: string) => void;
  onOpenReviewModal: (app: Application) => void;
  onRebookSuccess: () => void;
}

const GIG_STATUS_STYLE: Record<
  GigStatus,
  { label: string; badgeClass: string; rowClass: string }
> = {
  open: {
    label: 'Open',
    badgeClass: 'bg-violet-50 text-violet-800 border-violet-200',
    rowClass: 'bg-white border-slate-200',
  },
  in_progress: {
    label: 'Selected / Active',
    badgeClass: 'bg-[#FEF08A] text-[#1E1B4B] border-amber-300',
    rowClass: 'bg-amber-50/25 border-amber-200',
  },
  completed: {
    label: 'Completed',
    badgeClass: 'bg-[#6D28D9] text-white border-[#6D28D9]',
    rowClass: 'bg-violet-50/30 border-violet-200',
  },
  cancelled: {
    label: 'Closed',
    badgeClass: 'bg-red-50 text-red-800 border-red-200',
    rowClass: 'bg-red-50/15 border-red-200/70',
  },
};

const APP_STATUS_STYLE: Record<ApplicationStatus, { label: string; badgeClass: string }> = {
  applied: {
    label: 'Applied',
    badgeClass: 'bg-violet-50 text-violet-800 border-violet-200',
  },
  under_review: {
    label: 'Under Review',
    badgeClass: 'bg-[#FEF08A] text-[#1E1B4B] border-amber-300',
  },
  selected: {
    label: 'Selected',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  },
  rejected: {
    label: 'Rejected',
    badgeClass: 'bg-red-50 text-red-800 border-red-200',
  },
  completed: {
    label: 'Completed',
    badgeClass: 'bg-[#6D28D9] text-white border-[#6D28D9]',
  },
};

function getTimeGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

export const EmployerDashboard: React.FC<EmployerDashboardProps> = ({
  employerProfile,
  gigs,
  applications,
  myReviews,
  onOpenPostGig,
  onInspectWorker,
  onOpenReviewModal,
  onRebookSuccess,
}) => {
  const [selectedGigId, setSelectedGigId] = useState<string | null>(
    gigs[0]?.id || null
  );
  const [statusFilter, setStatusFilter] = useState<'all' | GigStatus>('all');
  const [isSeeding, setIsSeeding] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  const firstName = employerProfile.displayName.split(' ')[0] || 'there';

  const gigsById = useMemo(() => {
    const map: Record<string, Gig> = {};
    for (const g of gigs) map[g.id] = g;
    return map;
  }, [gigs]);

  const filteredGigs = gigs.filter((g) =>
    statusFilter === 'all' ? true : g.status === statusFilter
  );

  const activeGig =
    gigs.find((g) => g.id === selectedGigId) || filteredGigs[0] || gigs[0] || null;

  const gigApplications = activeGig
    ? applications.filter((a) => a.gigId === activeGig.id)
    : [];

  // 4 Stats
  const postedCount = gigs.length;
  const selectedWorkersCount = gigs.filter((g) => g.status === 'in_progress').length;
  const escrowHeldTotal = gigs
    .filter((g) => g.status === 'in_progress' && g.escrowStatus === 'held')
    .reduce((sum, g) => sum + (g.escrowAmount || g.budgetAmount), 0);
  const completedCount = gigs.filter((g) => g.status === 'completed').length;

  // "Next up" pinned ticket
  const nextUpGig =
    gigs.find((g) => g.status === 'in_progress') ||
    gigs.find((g) => g.status === 'open') ||
    null;

  const nextUpSelectedApp = nextUpGig?.selectedApplicationId
    ? applications.find((a) => a.id === nextUpGig.selectedApplicationId)
    : undefined;

  // "Worked together before" unique past completed workers
  const pastCompletedWorkers = useMemo(() => {
    const byWorker: Record<string, Application> = {};
    for (const app of applications) {
      if (app.status === 'completed' && !byWorker[app.workerId]) {
        byWorker[app.workerId] = app;
      }
    }
    return byWorker;
  }, [applications]);

  const pastWorkersList = useMemo(
    () => Object.values(pastCompletedWorkers),
    [pastCompletedWorkers]
  );

  const handleLoadStarterTickets = async () => {
    setIsSeeding(true);
    try {
      for (const tpl of SAMPLE_EMPLOYER_GIG_TEMPLATES) {
        await createGig({
          employerId: employerProfile.userId,
          employerName: employerProfile.displayName,
          companyName: employerProfile.companyName || employerProfile.displayName,
          employerPhotoUrl: employerProfile.photoUrl,
          ...tpl,
          isDemo: true,
        });
      }
    } finally {
      setIsSeeding(false);
    }
  };

  const handleMoveUnderReview = async (appId: string) => {
    setActionBusyId(appId);
    try {
      await updateApplicationStatus(appId, 'under_review');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleReject = async (appId: string) => {
    setActionBusyId(appId);
    try {
      await updateApplicationStatus(appId, 'rejected');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleSelectWorker = async (app: Application) => {
    setActionBusyId(app.id);
    try {
      await selectApplicantForGig(app, gigsById[app.gigId]);
    } finally {
      setActionBusyId(null);
    }
  };

  const handleCompleteGig = async (gig: Gig) => {
    if (!gig.selectedApplicationId) return;
    setActionBusyId(gig.id);
    try {
      await markGigAndApplicationCompleted(gig.id, gig.selectedApplicationId);
    } finally {
      setActionBusyId(null);
    }
  };

  const handleRebook = async (app: Application) => {
    setActionBusyId(app.id);
    try {
      const newId = await rebookCompletedApplication(
        app,
        gigsById[app.gigId],
        employerProfile
      );
      setSelectedGigId(newId);
      onRebookSuccess();
    } finally {
      setActionBusyId(null);
    }
  };

  const handleCancelGig = async (gigId: string) => {
    setActionBusyId(gigId);
    try {
      await cancelGig(gigId);
    } finally {
      setActionBusyId(null);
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
            {employerProfile.companyName || employerProfile.displayName} ·{' '}
            {myReviews.length > 0
              ? `${(myReviews.reduce((s, r) => s + r.rating, 0) / myReviews.length).toFixed(1)}★ Employer rating`
              : 'Escrow-protected fast hiring'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenPostGig}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          Post a gig
        </button>
      </div>

      {/* 2. Four Scannable Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-3xl font-mono font-bold text-[#1E1B4B] tabular-nums">
            {postedCount}
          </div>
          <div className="text-xs font-medium text-slate-500 mt-1">Posted Gigs</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-3xl font-mono font-bold text-emerald-700 tabular-nums">
            {selectedWorkersCount}
          </div>
          <div className="text-xs font-medium text-slate-500 mt-1">Selected</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-3xl font-mono font-bold text-[#6D28D9] tabular-nums">
            ${escrowHeldTotal.toLocaleString()}
          </div>
          <div className="text-xs font-medium text-slate-500 mt-1">Escrow Held</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-3xl font-mono font-bold text-[#1E1B4B] tabular-nums">
            {completedCount}
          </div>
          <div className="text-xs font-medium text-slate-500 mt-1">Completed</div>
        </div>
      </div>

      {/* 3. "Next up" Pinned Ticket Card with Darker Border */}
      <div className="bg-white border-2 border-[#1E1B4B] rounded-xl overflow-hidden">
        <div className="px-5 py-2.5 bg-[#FACC15] text-[#1E1B4B] flex items-center justify-between text-xs font-semibold">
          <span>Next up</span>
          <span className="font-mono">
            {nextUpGig ? nextUpGig.ticketCode : 'Ready to dispatch'}
          </span>
        </div>

        {!nextUpGig ? (
          <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold font-display text-[#1E1B4B]">
                Post a ticket from a template in 30 seconds
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Start with pre-filled scopes like “Event photographer, 4 hours” or load 3 starter tickets right away.
              </p>
            </div>
            <button
              type="button"
              disabled={isSeeding}
              onClick={handleLoadStarterTickets}
              className="px-4 py-2 text-xs font-semibold text-[#1E1B4B] bg-[#FEF08A] hover:bg-[#FDE047] rounded-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {isSeeding ? 'Publishing...' : 'Load 3 Starter Tickets'}
            </button>
          </div>
        ) : (
          <div className="p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 mb-1">
                  <span
                    className={`px-2.5 py-0.5 font-semibold border rounded-md ${
                      GIG_STATUS_STYLE[nextUpGig.status].badgeClass
                    }`}
                  >
                    {GIG_STATUS_STYLE[nextUpGig.status].label}
                  </span>
                  <span>·</span>
                  <span className="capitalize">{nextUpGig.workMode}</span>
                  <span>·</span>
                  <span className="font-mono">{nextUpGig.durationLabel}</span>
                </div>
                <h2 className="text-xl font-bold font-display text-[#1E1B4B]">
                  {nextUpGig.title}
                </h2>
                {nextUpSelectedApp && (
                  <p className="text-xs text-slate-600 mt-1">
                    Assigned to{' '}
                    <button
                      type="button"
                      onClick={() => onInspectWorker(nextUpSelectedApp.workerId)}
                      className="font-semibold text-[#6D28D9] hover:underline cursor-pointer"
                    >
                      {nextUpSelectedApp.workerName}
                    </button>
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {nextUpGig.status === 'in_progress' && (
                  <div className="px-3 py-1.5 rounded-lg bg-violet-50 border border-violet-200 text-xs">
                    <div className="text-[10px] text-slate-500 flex items-center gap-1">
                      <KeyRound className="w-3 h-3 text-[#6D28D9]" />
                      Arrival Code
                    </div>
                    <div className="font-mono font-bold text-[#1E1B4B] text-sm tabular-nums">
                      {nextUpGig.checkInCode || '4829'}
                    </div>
                  </div>
                )}

                <div className="text-right">
                  <div className="text-lg font-mono font-bold text-[#1E1B4B] tabular-nums">
                    ${(nextUpGig.escrowAmount || nextUpGig.budgetAmount).toLocaleString()}
                  </div>
                  <div className="inline-flex items-center gap-1 text-xs font-medium text-[#6D28D9]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {nextUpGig.escrowStatus === 'held'
                      ? 'Held in Escrow'
                      : nextUpGig.escrowStatus === 'released'
                        ? 'Escrow Released'
                        : 'Escrow Ready'}
                  </div>
                </div>
              </div>
            </div>

            {nextUpGig.status === 'in_progress' && nextUpGig.selectedApplicationId && (
              <div className="pt-3 border-t border-dashed border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-xs text-slate-600">
                  {nextUpGig.checkedInAt
                    ? 'Worker checked in on-site. Ready to complete and release escrow.'
                    : 'Share the 4-digit arrival code when the worker arrives, or mark completed anytime.'}
                </span>
                <button
                  type="button"
                  disabled={actionBusyId === nextUpGig.id}
                  onClick={() => handleCompleteGig(nextUpGig)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Mark Completed & Release Escrow
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* "Worked together before" Repeat-Hire Shortcut Strip */}
      {pastWorkersList.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[#6D28D9]" />
              <h2 className="text-sm font-bold font-display text-[#1E1B4B]">
                Worked together before
              </h2>
              <span className="text-xs text-slate-500">
                · One-tap rebook for trusted past talent
              </span>
            </div>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {pastWorkersList.length} {pastWorkersList.length === 1 ? 'person' : 'people'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {pastWorkersList.map((pastApp) => (
              <div
                key={pastApp.id}
                className="p-3.5 border border-slate-200 rounded-lg bg-violet-50/25 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {pastApp.workerPhotoUrl ? (
                    <img
                      src={pastApp.workerPhotoUrl}
                      alt={pastApp.workerName}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-lg bg-violet-100 text-[#1E1B4B] flex items-center justify-center font-bold text-xs shrink-0">
                      {pastApp.workerName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onInspectWorker(pastApp.workerId)}
                      className="text-xs font-bold text-[#1E1B4B] hover:text-[#6D28D9] hover:underline truncate block cursor-pointer"
                    >
                      {pastApp.workerName}
                    </button>
                    <div className="text-[11px] text-slate-500 truncate">
                      {pastApp.ticketCode} · {pastApp.gigTitle}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={actionBusyId === pastApp.id}
                  onClick={() => handleRebook(pastApp)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#1E1B4B] bg-[#FACC15] hover:bg-[#FDE047] rounded-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className="w-3 h-3" />
                  Rebook
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Status-Coloured Posted Gigs + Applicant Review Pane */}
      {gigs.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Status-Coloured Rows */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
                {(['all', 'open', 'in_progress', 'completed'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize whitespace-nowrap cursor-pointer ${
                      statusFilter === st
                        ? 'bg-white text-[#1E1B4B] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {st.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              {filteredGigs.map((gig) => {
                const isSelected = activeGig?.id === gig.id;
                const gigAppsCount = applications.filter((a) => a.gigId === gig.id).length;
                const style = GIG_STATUS_STYLE[gig.status];

                return (
                  <button
                    key={gig.id}
                    type="button"
                    onClick={() => setSelectedGigId(gig.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#6D28D9] ring-2 ring-[#6D28D9]/15 bg-white'
                        : style.rowClass
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span
                        className={`px-2 py-0.5 text-[11px] font-semibold border rounded ${style.badgeClass}`}
                      >
                        {style.label}
                      </span>
                      <span className="text-xs font-mono text-slate-500">
                        {gig.ticketCode}
                      </span>
                    </div>
                    <div className="font-semibold font-display text-[#1E1B4B] text-sm mb-1">
                      {gig.title}
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500 font-mono tabular-nums">
                      <span>
                        {gig.budgetType === 'fixed'
                          ? `$${gig.budgetAmount} Fixed`
                          : `$${gig.budgetAmount}/hr`}{' '}
                        · {gig.durationLabel}
                      </span>
                      <span>
                        {gigAppsCount} {gigAppsCount === 1 ? 'applicant' : 'applicants'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Selected Ticket & Applicant Queue */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            {activeGig ? (
              <>
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-dashed border-slate-200">
                  <div>
                    <div className="text-xs font-mono text-slate-500 mb-1">
                      {activeGig.ticketCode} · {activeGig.category} · {activeGig.workMode}
                    </div>
                    <h2 className="text-lg font-bold font-display text-[#1E1B4B]">
                      {activeGig.title}
                    </h2>
                    <div className="text-xs text-slate-600 mt-1 font-mono tabular-nums">
                      Escrow: ${(activeGig.escrowAmount || activeGig.budgetAmount).toLocaleString()} (
                      {activeGig.escrowStatus || 'unfunded'})
                      {activeGig.checkInCode && activeGig.status === 'in_progress'
                        ? ` · Arrival Code: ${activeGig.checkInCode}`
                        : ''}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {activeGig.status === 'in_progress' && activeGig.selectedApplicationId && (
                      <button
                        type="button"
                        disabled={actionBusyId === activeGig.id}
                        onClick={() => handleCompleteGig(activeGig)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-60"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Release Escrow & Complete
                      </button>
                    )}

                    {activeGig.status === 'open' && (
                      <button
                        type="button"
                        disabled={actionBusyId === activeGig.id}
                        onClick={() => handleCancelGig(activeGig.id)}
                        className="px-3 py-2 text-xs font-medium text-slate-600 border border-slate-200 hover:text-red-700 hover:border-red-200 rounded-lg whitespace-nowrap cursor-pointer"
                      >
                        Close Ticket
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-[#1E1B4B] mb-3">
                    Applicants & Assigned Talent ({gigApplications.length})
                  </h3>

                  {gigApplications.length === 0 ? (
                    <p className="text-sm text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded-lg">
                      No workers have applied to this ticket yet.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {gigApplications.map((app) => {
                        const appStyle = APP_STATUS_STYLE[app.status];
                        return (
                          <div
                            key={app.id}
                            className="p-4 border border-slate-200 rounded-xl space-y-3"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-start gap-3 min-w-0">
                                {app.workerPhotoUrl ? (
                                  <img
                                    src={app.workerPhotoUrl}
                                    alt={app.workerName}
                                    referrerPolicy="no-referrer"
                                    className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                                  />
                                ) : (
                                  <div className="w-10 h-10 rounded-lg bg-violet-100 text-[#1E1B4B] flex items-center justify-center font-bold text-sm shrink-0">
                                    {app.workerName.charAt(0).toUpperCase()}
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <button
                                    type="button"
                                    onClick={() => onInspectWorker(app.workerId)}
                                    className="text-sm font-semibold text-[#1E1B4B] hover:text-[#6D28D9] hover:underline cursor-pointer"
                                  >
                                    {app.workerName}
                                  </button>
                                  <div className="text-xs text-slate-600 truncate">
                                    {app.workerHeadline}
                                  </div>
                                  {pastCompletedWorkers[app.workerId] &&
                                    pastCompletedWorkers[app.workerId].id !== app.id && (
                                      <div className="text-[11px] font-semibold text-[#6D28D9] mt-0.5">
                                        Worked together before ·{' '}
                                        {pastCompletedWorkers[app.workerId].ticketCode}
                                      </div>
                                    )}
                                  {app.workerEducation && (
                                    <div className="text-xs text-slate-500 truncate mt-0.5">
                                      {app.workerEducation}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div className="text-right shrink-0 space-y-1">
                                <span
                                  className={`inline-block px-2 py-0.5 text-[11px] font-semibold border rounded ${appStyle.badgeClass}`}
                                >
                                  {appStyle.label}
                                </span>
                                <div className="text-xs font-mono font-semibold text-[#1E1B4B] tabular-nums">
                                  ${app.proposedRate.toLocaleString()}
                                </div>
                              </div>
                            </div>

                            <p className="text-xs text-slate-600 leading-relaxed">
                              {app.coverNote}
                            </p>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                              <span className="text-[11px] text-slate-500 truncate">
                                {app.workerSkills.join(' · ')}
                              </span>

                              <div className="flex items-center gap-2 shrink-0">
                                {app.status === 'applied' && activeGig.status === 'open' && (
                                  <button
                                    type="button"
                                    disabled={actionBusyId === app.id}
                                    onClick={() => handleMoveUnderReview(app.id)}
                                    className="px-3 py-1.5 text-xs font-medium text-[#1E1B4B] bg-[#FEF08A] hover:bg-[#FDE047] rounded-lg cursor-pointer"
                                  >
                                    Review
                                  </button>
                                )}

                                {(app.status === 'applied' || app.status === 'under_review') &&
                                  activeGig.status === 'open' && (
                                    <>
                                      <button
                                        type="button"
                                        disabled={actionBusyId === app.id}
                                        onClick={() => handleReject(app.id)}
                                        className="px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 hover:bg-red-50 rounded-lg cursor-pointer"
                                      >
                                        Decline
                                      </button>
                                      <button
                                        type="button"
                                        disabled={actionBusyId === app.id}
                                        onClick={() => handleSelectWorker(app)}
                                        className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg cursor-pointer"
                                      >
                                        Select & Hold Escrow
                                      </button>
                                    </>
                                  )}

                                {app.status === 'completed' && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={actionBusyId === app.id}
                                      onClick={() => handleRebook(app)}
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1E1B4B] bg-[#FACC15] hover:bg-[#FDE047] rounded-lg cursor-pointer disabled:opacity-60"
                                    >
                                      <RefreshCw className="w-3 h-3" />
                                      Rebook {app.workerName.split(' ')[0]}
                                    </button>

                                    {!app.employerReviewed ? (
                                      <button
                                        type="button"
                                        onClick={() => onOpenReviewModal(app)}
                                        className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg cursor-pointer"
                                      >
                                        Rate Worker
                                      </button>
                                    ) : (
                                      <span className="text-xs font-medium text-emerald-700">
                                        Reviewed
                                      </span>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-500">
                Select a ticket on the left to review applicants or rebook past talent.
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
