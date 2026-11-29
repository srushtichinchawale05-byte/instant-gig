import React, { useState } from 'react';
import { Bookmark, CheckCircle2, GraduationCap, ShieldCheck, X, Zap } from 'lucide-react';
import type { Application, Gig, Profile } from '../types/instantgig';
import { createGig, submitApplication } from '../services/firestoreService';

interface GigDetailModalProps {
  gig: Gig | null;
  onClose: () => void;
  currentUserProfile: Profile | null;
  existingApplication?: Application;
  isSaved: boolean;
  onToggleSave: (gig: Gig) => void;
  onRequireAuth: (role: 'worker' | 'employer') => void;
  onInspectProfile: (userId: string) => void;
  onAppliedSuccess: () => void;
  onPublishedDemoSuccess?: () => void;
}

export const GigDetailModal: React.FC<GigDetailModalProps> = ({
  gig,
  onClose,
  currentUserProfile,
  existingApplication,
  isSaved,
  onToggleSave,
  onRequireAuth,
  onInspectProfile,
  onAppliedSuccess,
  onPublishedDemoSuccess,
}) => {
  const [coverNote, setCoverNote] = useState('');
  const [proposedRate, setProposedRate] = useState<string>(
    gig ? String(gig.budgetAmount) : ''
  );
  const [availabilityNote, setAvailabilityNote] = useState('Available immediately');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!gig) return null;

  const isWorker = currentUserProfile?.accountType === 'worker';
  const isEmployer = currentUserProfile?.accountType === 'employer';
  const isOwnGig = currentUserProfile?.userId === gig.employerId;

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserProfile) {
      onRequireAuth('worker');
      return;
    }
    if (gig.isShowcaseOnly) return;

    setErrorMsg('');
    if (coverNote.trim().length < 5) {
      setErrorMsg('Please write a brief 1–2 sentence pitch (at least 5 characters).');
      return;
    }

    setIsSubmitting(true);
    try {
      await submitApplication({
        gig,
        workerProfile: currentUserProfile,
        coverNote: coverNote.trim(),
        proposedRate: Number(proposedRate) || gig.budgetAmount,
        availabilityNote: availabilityNote.trim() || 'Available immediately',
      });
      setCoverNote('');
      onAppliedSuccess();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit application.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDuplicateToLive = async () => {
    if (!currentUserProfile || !isEmployer) {
      onRequireAuth('employer');
      return;
    }
    setIsSubmitting(true);
    setErrorMsg('');
    try {
      await createGig({
        employerId: currentUserProfile.userId,
        employerName: currentUserProfile.displayName,
        companyName: currentUserProfile.companyName || currentUserProfile.displayName,
        employerPhotoUrl: currentUserProfile.photoUrl,
        title: gig.title,
        category: gig.category,
        description: gig.description,
        budgetType: gig.budgetType,
        budgetAmount: gig.budgetAmount,
        durationUnit: gig.durationUnit,
        durationValue: gig.durationValue,
        workMode: gig.workMode,
        location: gig.location,
        skills: gig.skills,
        studentFriendly: gig.studentFriendly,
        scheduleFit: gig.scheduleFit,
        startTimeLabel: gig.startTimeLabel,
        isDemo: true,
      });
      onPublishedDemoSuccess?.();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to publish live ticket.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const budgetLabel =
    gig.budgetType === 'fixed'
      ? `$${gig.budgetAmount.toLocaleString()} Fixed`
      : `$${gig.budgetAmount.toLocaleString()}/hr`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gig-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl my-8 overflow-hidden">
        {/* Top Ticket Strip */}
        <div className="px-6 py-4 bg-violet-50/40 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span className="font-mono font-semibold text-[#6D28D9] tabular-nums">
              {gig.ticketCode}
            </span>
            <span aria-hidden="true">·</span>
            <span>{gig.category}</span>
            <span aria-hidden="true">·</span>
            <span className="capitalize">{gig.workMode}</span>
            {gig.isShowcaseOnly && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#1E1B4B] font-semibold">Sample Ticket</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleSave(gig)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border flex items-center gap-1.5 cursor-pointer ${
                isSaved
                  ? 'border-[#6D28D9] bg-[#6D28D9]/10 text-[#6D28D9]'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-violet-300'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
              {isSaved ? 'Saved' : 'Save'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close ticket"
              className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Title & Employer */}
          <div>
            <h2
              id="gig-detail-title"
              className="text-2xl font-bold font-display text-[#1E1B4B] leading-tight mb-2"
            >
              {gig.title}
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
              <button
                type="button"
                onClick={() => onInspectProfile(gig.employerId)}
                className="font-semibold text-[#1E1B4B] hover:text-[#6D28D9] hover:underline cursor-pointer"
              >
                {gig.companyName}
              </button>
              <span aria-hidden="true">·</span>
              <span>Posted by {gig.employerName}</span>
              <span aria-hidden="true">·</span>
              <span>{gig.location}</span>
            </div>
          </div>

          {/* Ticket Stub Metrics */}
          <div className="grid grid-cols-3 gap-4 py-4 px-5 bg-violet-50/40 border border-violet-200 rounded-lg">
            <div>
              <div className="text-xs text-slate-500">Compensation</div>
              <div className="text-base font-mono font-semibold text-[#1E1B4B] tabular-nums mt-0.5">
                {budgetLabel}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Duration</div>
              <div className="text-base font-mono font-semibold text-[#1E1B4B] tabular-nums mt-0.5">
                {gig.durationLabel}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Escrow-Lite</div>
              <div className="inline-flex items-center gap-1 text-sm font-semibold text-[#6D28D9] mt-0.5">
                <ShieldCheck className="w-4 h-4" />
                Protected
              </div>
            </div>
          </div>

          {/* Scope & Skills */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#1E1B4B]">Scope & Deliverables</h3>
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {gig.description}
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-medium text-slate-500 mr-2">Required Skills:</span>
                <span className="text-xs text-slate-800 font-medium">
                  {gig.skills.join(' · ')}
                </span>
              </div>
              {gig.studentFriendly && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6D28D9]">
                  <GraduationCap className="w-3.5 h-3.5" />
                  {gig.scheduleFit || 'Student schedule friendly'}
                </span>
              )}
            </div>
          </div>

          {/* Applicant Insight Nudge */}
          <div className="px-4 py-2.5 rounded-lg bg-[#FEF08A]/55 border border-amber-300 flex items-center justify-between gap-3 text-xs text-[#1E1B4B]">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Zap className="w-3.5 h-3.5 fill-[#FACC15] text-[#6D28D9] shrink-0" />
              {gig.applicantsCount < 10
                ? gig.applicantsCount === 0
                  ? 'Applicant Insight: Be the first applicant — employers usually shortlist within hours.'
                  : `Applicant Insight: You're one of the first 10 applicants (${10 - gig.applicantsCount} early spots remaining).`
                : `Applicant Insight: ${gig.applicantsCount} workers applied — include a specific turnaround note to stand out.`}
            </span>
            <span className="font-mono font-semibold tabular-nums shrink-0">
              {gig.applicantsCount} applied
            </span>
          </div>

          {/* Perforated Divider */}
          <div className="border-t border-dashed border-slate-200" />

          {/* Action / Application Area */}
          {errorMsg && (
            <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          {existingApplication ? (
            <div className="p-4 rounded-lg border border-emerald-200 bg-emerald-50/70 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    Application status:{' '}
                    <span className="capitalize">
                      {existingApplication.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600">
                    Your proposed rate: ${existingApplication.proposedRate} ·{' '}
                    {existingApplication.availabilityNote}
                  </div>
                </div>
              </div>
            </div>
          ) : gig.isShowcaseOnly ? (
            <div className="p-4 rounded-lg border border-slate-200 bg-amber-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-[#1E1B4B]">
                  Reference Job Ticket
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  {isEmployer
                    ? 'Publish this sample ticket to the live board so workers can apply immediately.'
                    : 'Switch to Employer at the top to publish this ticket live, or apply to live employer tickets.'}
                </p>
              </div>
              {isEmployer ? (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleDuplicateToLive}
                  className="px-4 py-2 text-xs font-semibold text-[#1E1B4B] bg-[#FACC15] hover:bg-[#FDE047] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isSubmitting ? 'Publishing...' : 'Publish to Live Board'}
                </button>
              ) : !currentUserProfile ? (
                <button
                  type="button"
                  onClick={() => onRequireAuth('worker')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Sign In to Apply
                </button>
              ) : null}
            </div>
          ) : !currentUserProfile ? (
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm text-slate-600">
                Sign in with a Worker account to apply with your lean profile in one click.
              </p>
              <button
                type="button"
                onClick={() => onRequireAuth('worker')}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign In to Apply
              </button>
            </div>
          ) : isOwnGig ? (
            <p className="text-sm text-slate-500">
              You posted this ticket. Open your Dispatch dashboard to review applicants.
            </p>
          ) : !isWorker ? (
            <p className="text-sm text-slate-500">
              You are in Employer mode. Toggle to Worker at the top to apply to gigs.
            </p>
          ) : (
            <form onSubmit={handleApply} className="space-y-4">
              <h3 className="text-sm font-semibold text-[#1E1B4B]">
                Quick Apply with Your Profile ({currentUserProfile.displayName})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Proposed {gig.budgetType === 'fixed' ? 'Fixed Total ($)' : 'Hourly Rate ($/hr)'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100000}
                    required
                    value={proposedRate}
                    onChange={(e) => setProposedRate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Start Availability
                  </label>
                  <input
                    type="text"
                    required
                    value={availabilityNote}
                    onChange={(e) => setAvailabilityNote(e.target.value)}
                    placeholder="e.g. Can start today at 2 PM"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Short Pitch (Why you can finish this fast)
                </label>
                <textarea
                  rows={3}
                  required
                  value={coverNote}
                  onChange={(e) => setCoverNote(e.target.value)}
                  placeholder="Share 2–3 sentences on relevant experience and turnaround."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
                />
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Application'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
