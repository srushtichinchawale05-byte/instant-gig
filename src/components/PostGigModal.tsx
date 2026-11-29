import React, { useState } from 'react';
import { ShieldCheck, Sparkles, X } from 'lucide-react';
import { GIG_CATEGORIES, GIG_TEMPLATES } from '../data/showcaseData';
import { createGig } from '../services/firestoreService';
import {
  computeEscrowTotal,
  type BudgetType,
  type DurationUnit,
  type GigTemplate,
  type Profile,
  type WorkMode,
} from '../types/instantgig';

interface PostGigModalProps {
  isOpen: boolean;
  onClose: () => void;
  employerProfile: Profile | null;
  onCreated: () => void;
}

export const PostGigModal: React.FC<PostGigModalProps> = ({
  isOpen,
  onClose,
  employerProfile,
  onCreated,
}) => {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>('Design & Creative');
  const [description, setDescription] = useState('');
  const [budgetType, setBudgetType] = useState<BudgetType>('fixed');
  const [budgetAmount, setBudgetAmount] = useState('280');
  const [durationValue, setDurationValue] = useState('4');
  const [durationUnit, setDurationUnit] = useState<DurationUnit>('hours');
  const [workMode, setWorkMode] = useState<WorkMode>('on-site');
  const [location, setLocation] = useState(employerProfile?.location || 'Austin, TX');
  const [skillsInput, setSkillsInput] = useState('Figma, Responsive QA');
  const [studentFriendly, setStudentFriendly] = useState(true);
  const [scheduleFit, setScheduleFit] = useState('Flexible / Weekend shift');
  const [startTimeLabel, setStartTimeLabel] = useState('Tomorrow · 10:00 AM');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !employerProfile) return null;

  const applyTemplate = (tpl: GigTemplate) => {
    setSelectedTemplateId(tpl.id);
    setTitle(tpl.title);
    setCategory(tpl.category);
    setDescription(tpl.description);
    setBudgetType(tpl.budgetType);
    setBudgetAmount(String(tpl.budgetAmount));
    setDurationValue(String(tpl.durationValue));
    setDurationUnit(tpl.durationUnit);
    setWorkMode(tpl.workMode);
    setSkillsInput(tpl.skills.join(', '));
    setStudentFriendly(tpl.studentFriendly);
    setScheduleFit(tpl.scheduleFit);
  };

  const estimatedEscrow = computeEscrowTotal(
    budgetType,
    Number(budgetAmount) || 0,
    durationUnit,
    Number(durationValue) || 1
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (title.trim().length < 3) {
      setErrorMsg('Gig title must be at least 3 characters.');
      return;
    }
    if (description.trim().length < 10) {
      setErrorMsg('Please describe the deliverable in at least 10 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      await createGig({
        employerId: employerProfile.userId,
        employerName: employerProfile.displayName,
        companyName: employerProfile.companyName || employerProfile.displayName,
        employerPhotoUrl: employerProfile.photoUrl,
        title: title.trim(),
        category,
        description: description.trim(),
        budgetType,
        budgetAmount: Number(budgetAmount) || 100,
        durationUnit,
        durationValue: Number(durationValue) || 1,
        workMode,
        location: location.trim() || 'Remote',
        skills: skillsInput
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        studentFriendly,
        scheduleFit: studentFriendly ? scheduleFit.trim() : undefined,
        startTimeLabel: startTimeLabel.trim() || 'Starts soon',
        isDemo: false,
      });

      setTitle('');
      setDescription('');
      setSelectedTemplateId('');
      onCreated();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to post gig ticket.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-gig-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl my-8 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-violet-50/40 flex items-center justify-between">
          <div>
            <h2 id="post-gig-title" className="text-lg font-bold font-display text-[#1E1B4B]">
              Post a Gig Ticket in 30 Seconds
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Posting as {employerProfile.companyName || employerProfile.displayName}
            </p>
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
          {/* Quick Gig Templates */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1E1B4B] mb-2">
              <Sparkles className="w-3.5 h-3.5 text-[#6D28D9]" />
              Quick Gig Templates (pre-fills deliverables & pricing)
            </div>
            <div className="flex flex-wrap gap-2">
              {GIG_TEMPLATES.map((tpl) => {
                const active = selectedTemplateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FACC15] border-[#EAB308] text-[#1E1B4B] font-semibold'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-violet-300 hover:text-[#6D28D9]'
                    }`}
                  >
                    {tpl.label}
                  </button>
                );
              })}
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Gig Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Event Photographer & Candid Selects (4 Hours)"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#6D28D9]"
              >
                {GIG_CATEGORIES.filter((c) => c !== 'All Categories').map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Deliverable & Scope
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain exact output, shift expectations, and deadline."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Budget Type
              </label>
              <select
                value={budgetType}
                onChange={(e) => setBudgetType(e.target.value as BudgetType)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#6D28D9]"
              >
                <option value="fixed">Fixed Price</option>
                <option value="hourly">Hourly Rate</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Amount ($)
              </label>
              <input
                type="number"
                min={5}
                max={100000}
                required
                value={budgetAmount}
                onChange={(e) => setBudgetAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Duration
              </label>
              <input
                type="number"
                min={1}
                max={90}
                required
                value={durationValue}
                onChange={(e) => setDurationValue(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Unit
              </label>
              <select
                value={durationUnit}
                onChange={(e) => setDurationUnit(e.target.value as DurationUnit)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#6D28D9]"
              >
                <option value="hours">Hours</option>
                <option value="days">Days</option>
                <option value="weeks">Weeks</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Work Mode
              </label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                {(['remote', 'hybrid', 'on-site'] as WorkMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setWorkMode(mode)}
                    className={`py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer transition-colors ${
                      workMode === mode
                        ? 'bg-white text-[#1E1B4B] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {mode}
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

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Start Window
              </label>
              <input
                type="text"
                value={startTimeLabel}
                onChange={(e) => setStartTimeLabel(e.target.value)}
                placeholder="e.g. Tomorrow · 2 PM"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Required Skills (comma-separated)
              </label>
              <input
                type="text"
                required
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
              />
            </div>

            <label className="flex items-center gap-2.5 p-2.5 border border-slate-200 rounded-lg cursor-pointer bg-slate-50/70">
              <input
                type="checkbox"
                checked={studentFriendly}
                onChange={(e) => setStudentFriendly(e.target.checked)}
                className="rounded accent-[#6D28D9]"
              />
              <span className="text-xs font-medium text-slate-800">
                Student-friendly (fits around class timetables)
              </span>
            </label>
          </div>

          {/* Escrow-lite Preview Strip */}
          <div className="p-3.5 rounded-lg bg-violet-50 border border-violet-200 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-[#1E1B4B]">
              <ShieldCheck className="w-4 h-4 text-[#6D28D9] shrink-0" />
              <span>
                <strong>Escrow-lite protection:</strong>{' '}
                <span className="font-mono font-semibold tabular-nums">
                  ${estimatedEscrow.toLocaleString()}
                </span>{' '}
                will be held when you select a worker and released upon completion.
              </span>
            </div>
          </div>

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
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {isSubmitting ? 'Publishing Ticket...' : 'Publish Gig Ticket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
