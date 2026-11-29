import React, { useState } from 'react';
import { CalendarClock, X } from 'lucide-react';
import { createAvailabilitySlot } from '../services/firestoreService';
import type { Profile, WorkMode } from '../types/instantgig';

interface PublishSlotModalProps {
  isOpen: boolean;
  onClose: () => void;
  workerProfile: Profile | null;
  onCreated: () => void;
}

export const PublishSlotModal: React.FC<PublishSlotModalProps> = ({
  isOpen,
  onClose,
  workerProfile,
  onCreated,
}) => {
  const [title, setTitle] = useState('On-Site Event Ops or Frontend Sprint');
  const [slotDateLabel, setSlotDateLabel] = useState('Tomorrow');
  const [timeWindow, setTimeWindow] = useState('1:00 PM – 5:00 PM');
  const [durationHours, setDurationHours] = useState('4');
  const [hourlyRate, setHourlyRate] = useState('38');
  const [workMode, setWorkMode] = useState<WorkMode>('on-site');
  const [location, setLocation] = useState(workerProfile?.location || 'Austin, TX');
  const [studentFriendly, setStudentFriendly] = useState(
    Boolean(workerProfile?.studentVerified)
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen || !workerProfile) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) {
      setErrorMsg('Please describe what employers can book you for.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');
    try {
      await createAvailabilitySlot({
        workerProfile,
        title: title.trim(),
        slotDateLabel: slotDateLabel.trim() || 'Tomorrow',
        timeWindow: timeWindow.trim() || '9:00 AM – 1:00 PM',
        durationHours: Number(durationHours) || 4,
        hourlyRate: Number(hourlyRate) || 35,
        workMode,
        location: location.trim() || 'Remote',
        studentFriendly,
      });
      onCreated();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to publish slot.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="publish-slot-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg my-8 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-amber-50/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-[#6D28D9]" />
            <h2 id="publish-slot-title" className="text-base font-bold font-display text-[#1E1B4B]">
              Publish Instant-Book Time Slot
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-xs text-slate-600">
            Employers can book this open window directly without waiting for applications. Funds are held in escrow-lite automatically.
          </p>

          {errorMsg && (
            <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              What You Can Deliver in This Slot
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Event Photography or Figma UI Polish"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Date Label
              </label>
              <input
                type="text"
                required
                value={slotDateLabel}
                onChange={(e) => setSlotDateLabel(e.target.value)}
                placeholder="e.g. Tomorrow, Sat Dec 2"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Time Window
              </label>
              <input
                type="text"
                required
                value={timeWindow}
                onChange={(e) => setTimeWindow(e.target.value)}
                placeholder="e.g. 1:00 PM – 5:00 PM"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Duration (Hours)
              </label>
              <input
                type="number"
                min={1}
                max={40}
                required
                value={durationHours}
                onChange={(e) => setDurationHours(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Hourly Rate ($/hr)
              </label>
              <input
                type="number"
                min={10}
                max={5000}
                required
                value={hourlyRate}
                onChange={(e) => setHourlyRate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Work Mode
              </label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                {(['remote', 'hybrid', 'on-site'] as WorkMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setWorkMode(m)}
                    className={`py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                      workMode === m ? 'bg-white text-[#1E1B4B] shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Location
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={studentFriendly}
              onChange={(e) => setStudentFriendly(e.target.checked)}
              className="accent-[#6D28D9]"
            />
            Fits around my class timetable (Student Mode slot)
          </label>

          <div className="pt-2 flex items-center justify-end gap-3">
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
              className="px-5 py-2.5 text-sm font-semibold text-[#1E1B4B] bg-[#FACC15] hover:bg-[#FDE047] rounded-lg cursor-pointer disabled:opacity-60"
            >
              {isSubmitting ? 'Publishing...' : 'Publish Instant Slot'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
