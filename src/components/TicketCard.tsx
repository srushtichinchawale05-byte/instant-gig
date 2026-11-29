import React from 'react';
import { Bookmark, ShieldCheck, Zap } from 'lucide-react';
import type { ApplicationStatus, Gig } from '../types/instantgig';

interface TicketCardProps {
  gig: Gig;
  isSaved: boolean;
  existingApplicationStatus?: ApplicationStatus;
  onInspect: (gig: Gig) => void;
  onToggleSave: (gig: Gig) => void;
  onInspectEmployer?: (employerId: string) => void;
}

const WORK_MODE_LABEL: Record<Gig['workMode'], string> = {
  remote: 'Remote',
  hybrid: 'Hybrid',
  'on-site': 'On-site',
};

const APPLICATION_STATUS_TEXT: Record<ApplicationStatus, string> = {
  applied: 'Applied',
  under_review: 'Under Review',
  selected: 'Selected',
  rejected: 'Rejected',
  completed: 'Completed',
};

export const TicketCard: React.FC<TicketCardProps> = ({
  gig,
  isSaved,
  existingApplicationStatus,
  onInspect,
  onToggleSave,
  onInspectEmployer,
}) => {
  const budgetText =
    gig.budgetType === 'fixed'
      ? `$${gig.budgetAmount.toLocaleString()} Fixed`
      : `$${gig.budgetAmount.toLocaleString()}/hr`;

  const timeLabel = gig.startTimeLabel || gig.postedAgoLabel || 'Active today';

  return (
    <article className="bg-white border border-slate-200 rounded-xl hover:border-violet-300 transition-colors flex flex-col justify-between">
      {/* Upper Job Ticket Body */}
      <div className="p-5 pb-4">
        {/* Quiet 1-line unboxed kicker */}
        <div className="flex items-center justify-between gap-3 text-xs text-slate-500 mb-2.5">
          <div className="flex items-center gap-2 min-w-0 truncate">
            <span className="font-mono font-semibold text-[#6D28D9] tabular-nums shrink-0">
              {gig.ticketCode}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{gig.category}</span>
            <span aria-hidden="true">·</span>
            <span className="shrink-0">{timeLabel}</span>
          </div>
          <span className="text-slate-800 font-medium whitespace-nowrap shrink-0">
            {WORK_MODE_LABEL[gig.workMode]}
          </span>
        </div>

        {/* Title & Company */}
        <h3 className="text-lg font-semibold font-display text-[#1E1B4B] leading-snug mb-1.5">
          <button
            type="button"
            onClick={() => onInspect(gig)}
            className="text-left hover:text-[#6D28D9] transition-colors cursor-pointer"
          >
            {gig.title}
          </button>
        </h3>

        <div className="flex items-center gap-2 text-sm text-slate-600 mb-3">
          {onInspectEmployer ? (
            <button
              type="button"
              onClick={() => onInspectEmployer(gig.employerId)}
              className="font-medium text-slate-800 hover:text-[#6D28D9] hover:underline cursor-pointer truncate"
            >
              {gig.companyName}
            </button>
          ) : (
            <span className="font-medium text-slate-800 truncate">{gig.companyName}</span>
          )}
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="text-slate-500 truncate">{gig.location}</span>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed line-clamp-2 mb-3">
          {gig.description}
        </p>

        {/* Unboxed inline skills + applicant insight */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span className="truncate">{gig.skills.join(' · ')}</span>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-700 shrink-0">
            <ShieldCheck className="w-3.5 h-3.5 text-[#6D28D9]" />
            Escrow-protected
            {gig.studentFriendly && ' · Student fit'}
          </span>
        </div>

        {/* Applicant Insight nudge */}
        <div className="mt-2.5 text-xs font-medium flex items-center gap-1.5">
          {gig.applicantsCount < 10 ? (
            <span className="inline-flex items-center gap-1.5 text-[#6D28D9]">
              <Zap className="w-3.5 h-3.5 fill-[#FACC15] text-[#6D28D9] shrink-0" />
              {gig.applicantsCount === 0
                ? 'Be the first to apply — fast shortlist'
                : `You're one of the first 10 applicants (${gig.applicantsCount} applied)`}
            </span>
          ) : (
            <span className="text-slate-500">
              {gig.applicantsCount} applicants · Active review
            </span>
          )}
        </div>
      </div>

      {/* Perforated Ticket Divider with side cutouts */}
      <div className="relative flex items-center">
        <div
          aria-hidden="true"
          className="w-2.5 h-5 -ml-px rounded-r-full bg-[#FAF9FE] border-y border-r border-slate-200 shrink-0"
        />
        <div className="flex-1 border-t border-dashed border-slate-200" />
        <div
          aria-hidden="true"
          className="w-2.5 h-5 -mr-px rounded-l-full bg-[#FAF9FE] border-y border-l border-slate-200 shrink-0"
        />
      </div>

      {/* Ticket Stub Footer */}
      <div className="px-5 py-3.5 bg-violet-50/35 rounded-b-xl flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div>
            <div className="text-[11px] text-slate-500">Compensation</div>
            <div className="text-sm font-mono font-semibold text-[#1E1B4B] tabular-nums whitespace-nowrap">
              {budgetText}
            </div>
          </div>
          <div className="h-6 w-px bg-slate-200 shrink-0" />
          <div>
            <div className="text-[11px] text-slate-500">Duration</div>
            <div className="text-sm font-mono font-medium text-slate-800 tabular-nums whitespace-nowrap">
              {gig.durationLabel}
            </div>
          </div>
          <div className="hidden sm:block h-6 w-px bg-slate-200 shrink-0" />
          <div className="hidden sm:block">
            <div className="text-[11px] text-slate-500">Applicants</div>
            <div className="text-sm font-mono font-medium text-slate-700 tabular-nums">
              {gig.applicantsCount}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onToggleSave(gig)}
            aria-label={isSaved ? 'Remove saved gig' : 'Save gig'}
            title={isSaved ? 'Saved' : 'Save gig'}
            className={`p-2 rounded-lg border transition-colors cursor-pointer ${
              isSaved
                ? 'border-[#6D28D9] bg-[#6D28D9]/10 text-[#6D28D9]'
                : 'border-slate-200 bg-white text-slate-500 hover:text-[#6D28D9] hover:border-violet-300'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => onInspect(gig)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              existingApplicationStatus
                ? 'bg-[#FEF08A] text-[#1E1B4B] hover:bg-[#FDE047]'
                : 'bg-[#1E1B4B] text-white hover:bg-[#6D28D9]'
            }`}
          >
            {existingApplicationStatus
              ? APPLICATION_STATUS_TEXT[existingApplicationStatus]
              : 'View Ticket'}
          </button>
        </div>
      </div>
    </article>
  );
};
