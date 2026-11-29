import React from 'react';
import { CalendarClock, Star, Zap } from 'lucide-react';
import type { AvailabilitySlot } from '../types/instantgig';

interface AvailabilitySlotCardProps {
  slot: AvailabilitySlot;
  canBook: boolean;
  isBooking?: boolean;
  workedTogetherBefore?: boolean;
  onBookSlot: (slot: AvailabilitySlot) => void;
  onInspectWorker: (workerId: string) => void;
}

export const AvailabilitySlotCard: React.FC<AvailabilitySlotCardProps> = ({
  slot,
  canBook,
  isBooking = false,
  workedTogetherBefore = false,
  onBookSlot,
  onInspectWorker,
}) => {
  const totalEst = Math.round(slot.hourlyRate * slot.durationHours);

  return (
    <article className="bg-white border border-slate-200 rounded-xl hover:border-violet-300 transition-colors flex flex-col justify-between">
      <div className="p-5 pb-4">
        {/* Top unboxed kicker */}
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-3">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#6D28D9]">
            <Zap className="w-3.5 h-3.5 fill-[#FACC15] text-[#6D28D9]" />
            Instant-Book Slot
            {workedTogetherBefore && (
              <span className="text-[#1E1B4B] font-semibold">
                · Worked together before
              </span>
            )}
          </span>
          <span className="capitalize font-medium text-slate-700">
            {slot.workMode} · {slot.location}
          </span>
        </div>

        {/* Worker Row */}
        <div className="flex items-start gap-3 mb-3">
          {slot.workerPhotoUrl ? (
            <img
              src={slot.workerPhotoUrl}
              alt={slot.workerName}
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0"
            />
          ) : (
            <div className="w-11 h-11 rounded-lg bg-violet-100 text-[#1E1B4B] flex items-center justify-center font-bold font-display text-sm shrink-0">
              {slot.workerName.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onInspectWorker(slot.workerId)}
                className="text-sm font-bold font-display text-[#1E1B4B] hover:text-[#6D28D9] hover:underline truncate cursor-pointer"
              >
                {slot.workerName}
              </button>
              {slot.workerRating && (
                <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-slate-800 tabular-nums shrink-0">
                  <Star className="w-3.5 h-3.5 fill-[#FACC15] text-[#F59E0B]" />
                  {slot.workerRating.toFixed(1)}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 truncate">{slot.workerHeadline}</p>
            {slot.workerEducation && (
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                {slot.workerEducation}
              </p>
            )}
          </div>
        </div>

        <h3 className="text-base font-semibold font-display text-slate-900 mb-2">
          {slot.title}
        </h3>

        <div className="flex items-center gap-2 text-xs text-slate-700 mb-3">
          <CalendarClock className="w-3.5 h-3.5 text-[#6D28D9] shrink-0" />
          <span className="font-medium">{slot.slotDateLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{slot.timeWindow}</span>
        </div>

        <p className="text-xs text-slate-500 truncate">
          {slot.workerSkills.join(' · ')}
        </p>
      </div>

      {/* Perforated Divider */}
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

      <div className="px-5 py-3.5 bg-amber-50/40 rounded-b-xl flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div>
            <div className="text-[11px] text-slate-500">Slot Total (Escrow)</div>
            <div className="text-sm font-mono font-semibold text-[#1E1B4B] tabular-nums">
              ${totalEst.toLocaleString()}
            </div>
          </div>
          <div className="h-6 w-px bg-slate-200" />
          <div>
            <div className="text-[11px] text-slate-500">Rate & Length</div>
            <div className="text-sm font-mono font-medium text-slate-700 tabular-nums">
              ${slot.hourlyRate}/hr · {slot.durationHours}h
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={isBooking}
          onClick={() => onBookSlot(slot)}
          className="px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer bg-[#FACC15] text-[#1E1B4B] hover:bg-[#FDE047] disabled:opacity-60"
        >
          {isBooking ? 'Booking...' : canBook ? 'Instant Book' : 'Book as Employer'}
        </button>
      </div>
    </article>
  );
};
