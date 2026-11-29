import React, { useState } from 'react';
import { Briefcase, GraduationCap, UserCheck, X } from 'lucide-react';
import { signInWithPopup, type User } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { createAccountAndProfile } from '../services/firestoreService';
import { PRESET_AVATARS } from '../data/showcaseData';
import type { AccountType } from '../types/instantgig';

interface AuthOnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  firebaseUser: User | null;
  needsOnboarding: boolean;
  initialRole?: AccountType;
  onCompleted: () => void;
}

export const AuthOnboardingModal: React.FC<AuthOnboardingModalProps> = ({
  isOpen,
  onClose,
  firebaseUser,
  needsOnboarding,
  initialRole = 'worker',
  onCompleted,
}) => {
  const [accountType, setAccountType] = useState<AccountType>(initialRole);
  const [displayName, setDisplayName] = useState(firebaseUser?.displayName || '');
  const [headline, setHeadline] = useState('');
  const [location, setLocation] = useState('Austin, TX');
  const [photoUrl, setPhotoUrl] = useState(
    firebaseUser?.photoURL || PRESET_AVATARS[0].url
  );
  const [skillsInput, setSkillsInput] = useState('Figma, React, Event Operations');

  // Worker + Student Mode fields
  const [education, setEducation] = useState('');
  const [studentVerified, setStudentVerified] = useState(true);
  const [universityName, setUniversityName] = useState('');
  const [classSchedule, setClassSchedule] = useState('Free Tue/Thu after 2 PM & Weekends');
  const [resumeSummary, setResumeSummary] = useState('');
  const [resumeUrl, setResumeUrl] = useState('');
  const [availability, setAvailability] = useState('Available immediately · Flexible hours');

  // Employer fields
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('Technology & Startups');
  const [companyBio, setCompanyBio] = useState('');

  const [authError, setAuthError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to sign in with Google right now.'
      );
    }
  };

  const handleOnboardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setAuthError('');

    if (!displayName.trim()) {
      setAuthError('Please enter your name.');
      return;
    }
    if (accountType === 'employer' && !companyName.trim()) {
      setAuthError('Please enter your company or organization name.');
      return;
    }

    setIsSubmitting(true);
    try {
      const parsedSkills = skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      await createAccountAndProfile({
        uid: firebaseUser.uid,
        email: firebaseUser.email || 'user@instantgig.app',
        accountType,
        displayName: displayName.trim(),
        headline:
          headline.trim() ||
          (accountType === 'employer'
            ? `Hiring fast-turnaround talent at ${companyName.trim()}`
            : 'Available for short-term project sprints'),
        location: location.trim() || 'Remote',
        photoUrl: photoUrl.trim(),
        skills: parsedSkills,
        education: accountType === 'worker' ? education : undefined,
        studentVerified: accountType === 'worker' ? studentVerified : undefined,
        universityName: accountType === 'worker' ? universityName : undefined,
        classSchedule: accountType === 'worker' ? classSchedule : undefined,
        resumeSummary: accountType === 'worker' ? resumeSummary : undefined,
        resumeUrl: accountType === 'worker' ? resumeUrl : undefined,
        availability: accountType === 'worker' ? availability : undefined,
        companyName: accountType === 'employer' ? companyName : undefined,
        industry: accountType === 'employer' ? industry : undefined,
        companyBio: accountType === 'employer' ? companyBio : undefined,
      });
      onCompleted();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to save your profile.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl my-8 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-violet-50/40">
          <div>
            <h2 id="auth-modal-title" className="text-lg font-bold font-display text-[#1E1B4B]">
              {firebaseUser && needsOnboarding
                ? 'Complete your InstantGig account'
                : 'Sign in to InstantGig'}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Choose Worker or Employer track—you can switch tracks anytime.
            </p>
          </div>
          {!needsOnboarding && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-2 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="p-6">
          {/* Account Type Segmented Selector */}
          <div className="mb-6">
            <label className="block text-xs font-medium text-slate-600 mb-2">
              Choose your account track
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setAccountType('worker')}
                className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                  accountType === 'worker'
                    ? 'border-[#6D28D9] bg-violet-50/60 text-slate-900'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm text-[#1E1B4B] mb-1">
                  <UserCheck className="w-4 h-4 text-[#6D28D9]" />
                  Worker Account
                </div>
                <p className="text-xs text-slate-500">
                  Apply to gigs, post instant-book slots, check in on-site, earn ratings.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setAccountType('employer')}
                className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                  accountType === 'employer'
                    ? 'border-[#6D28D9] bg-violet-50/60 text-slate-900'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm text-[#1E1B4B] mb-1">
                  <Briefcase className="w-4 h-4 text-[#6D28D9]" />
                  Employer Account
                </div>
                <p className="text-xs text-slate-500">
                  Post 30-sec template tickets, instant-book workers, hold escrow, rebook fast.
                </p>
              </button>
            </div>
          </div>

          {authError && (
            <div className="mb-4 p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-700">
              {authError}
            </div>
          )}

          {!firebaseUser ? (
            <div className="space-y-4">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="w-full py-3 px-4 bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
              >
                Continue with Google as {accountType === 'employer' ? 'Employer' : 'Worker'}
              </button>
              <p className="text-xs text-center text-slate-500">
                Sign-in uses your verified Google account.
              </p>
            </div>
          ) : (
            <form onSubmit={handleOnboardingSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {accountType === 'employer' ? 'Your Name' : 'Full Name'}
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder={firebaseUser.displayName || 'e.g. Jordan Taylor'}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
                  />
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

              {accountType === 'employer' ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Company / Organization Name
                      </label>
                      <input
                        type="text"
                        required
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="e.g. Northstar Pop-Up Labs"
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Industry
                      </label>
                      <input
                        type="text"
                        value={industry}
                        onChange={(e) => setIndustry(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Company Summary
                    </label>
                    <textarea
                      rows={2}
                      value={companyBio}
                      onChange={(e) => setCompanyBio(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Headline
                    </label>
                    <input
                      type="text"
                      required
                      value={headline}
                      onChange={(e) => setHeadline(e.target.value)}
                      placeholder="e.g. CS Senior · React & Event Tech Specialist"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Education
                      </label>
                      <input
                        type="text"
                        value={education}
                        onChange={(e) => setEducation(e.target.value)}
                        placeholder="e.g. B.S. Computer Science"
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Availability
                      </label>
                      <input
                        type="text"
                        value={availability}
                        onChange={(e) => setAvailability(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
                      />
                    </div>
                  </div>

                  {/* Student Mode Block */}
                  <div className="p-3.5 rounded-lg border border-violet-200 bg-violet-50/40 space-y-3">
                    <label className="flex items-center gap-2 text-xs font-semibold text-[#1E1B4B] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={studentVerified}
                        onChange={(e) => setStudentVerified(e.target.checked)}
                        className="accent-[#6D28D9]"
                      />
                      <GraduationCap className="w-4 h-4 text-[#6D28D9]" />
                      Enable Student Mode (match gigs around class timetable)
                    </label>
                    {studentVerified && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={universityName}
                          onChange={(e) => setUniversityName(e.target.value)}
                          placeholder="University (e.g. UT Austin)"
                          className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#6D28D9]"
                        />
                        <input
                          type="text"
                          value={classSchedule}
                          onChange={(e) => setClassSchedule(e.target.value)}
                          placeholder="Free windows (e.g. Tue/Thu PM)"
                          className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#6D28D9]"
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Lean Resume Summary
                    </label>
                    <textarea
                      rows={2}
                      value={resumeSummary}
                      onChange={(e) => setResumeSummary(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Skills (comma-separated)
                </label>
                <input
                  type="text"
                  value={skillsInput}
                  onChange={(e) => setSkillsInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Profile Photo
                </label>
                <div className="flex items-center gap-3">
                  {PRESET_AVATARS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => setPhotoUrl(preset.url)}
                      className={`flex items-center gap-2 p-1.5 pr-2.5 rounded-lg border text-xs cursor-pointer ${
                        photoUrl === preset.url
                          ? 'border-[#6D28D9] bg-violet-50 text-[#1E1B4B] font-medium'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        referrerPolicy="no-referrer"
                        className="w-7 h-7 rounded-md object-cover"
                      />
                      <span className="hidden sm:inline">{preset.label.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 bg-[#6D28D9] hover:bg-[#5B21B6] disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  {isSubmitting
                    ? 'Creating Account...'
                    : `Finish ${accountType === 'employer' ? 'Employer' : 'Worker'} Setup`}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
