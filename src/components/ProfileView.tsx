import React, { useState } from 'react';
import { Award, BadgeCheck, GraduationCap, LogOut, Quote, Star } from 'lucide-react';
import { PRESET_AVATARS } from '../data/showcaseData';
import { updateProfileInfo } from '../services/firestoreService';
import type { AccountType, Profile, Recommendation, Review } from '../types/instantgig';

interface ProfileViewProps {
  profile: Profile;
  email: string;
  reviews: Review[];
  recommendations: Recommendation[];
  onOpenSkillQuiz: () => void;
  onSignOut: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  email,
  reviews,
  recommendations,
  onOpenSkillQuiz,
  onSignOut,
}) => {
  const [accountType, setAccountType] = useState<AccountType>(profile.accountType);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [headline, setHeadline] = useState(profile.headline);
  const [location, setLocation] = useState(profile.location);
  const [photoUrl, setPhotoUrl] = useState(profile.photoUrl || PRESET_AVATARS[0].url);
  const [skillsInput, setSkillsInput] = useState(profile.skills.join(', '));

  const [education, setEducation] = useState(profile.education || '');
  const [studentVerified, setStudentVerified] = useState(Boolean(profile.studentVerified));
  const [universityName, setUniversityName] = useState(profile.universityName || '');
  const [classSchedule, setClassSchedule] = useState(profile.classSchedule || '');
  const [resumeSummary, setResumeSummary] = useState(profile.resumeSummary || '');
  const [resumeUrl, setResumeUrl] = useState(profile.resumeUrl || '');
  const [availability, setAvailability] = useState(profile.availability || '');

  const [companyName, setCompanyName] = useState(profile.companyName || '');
  const [industry, setIndustry] = useState(profile.industry || '');
  const [companyBio, setCompanyBio] = useState(profile.companyBio || '');
  const [website, setWebsite] = useState(profile.website || '');

  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : 'New';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveMessage('');
    try {
      const switched = accountType !== profile.accountType;
      await updateProfileInfo(
        profile.userId,
        {
          accountType,
          displayName,
          headline,
          location,
          photoUrl,
          skills: skillsInput
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          education,
          studentVerified,
          universityName,
          classSchedule,
          resumeSummary,
          resumeUrl,
          availability,
          companyName,
          industry,
          companyBio,
          website,
        },
        switched
      );
      setSaveMessage('Profile saved.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: Profile Editor */}
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="flex items-center gap-4">
            <img
              src={photoUrl || PRESET_AVATARS[0].url}
              alt={displayName}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
            />
            <div>
              <h1 className="text-xl font-bold font-display text-[#1E1B4B]">
                {profile.displayName}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {email} · Account track:{' '}
                <span className="font-semibold capitalize text-[#6D28D9]">
                  {accountType}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 hover:border-slate-300 hover:text-slate-900 rounded-lg cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          {/* Switch account mode */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Active Account Track
            </label>
            <div className="inline-flex p-1 bg-slate-100 rounded-lg">
              {(['worker', 'employer'] as AccountType[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setAccountType(mode)}
                  className={`px-4 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                    accountType === mode
                      ? 'bg-white text-[#1E1B4B] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Display Name
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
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

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Headline
            </label>
            <input
              type="text"
              required
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
            />
          </div>

          {accountType === 'worker' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Education
                  </label>
                  <input
                    type="text"
                    value={education}
                    onChange={(e) => setEducation(e.target.value)}
                    placeholder="e.g. B.S. Design, UT Austin"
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
                    placeholder="e.g. Evenings & weekends"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
                  />
                </div>
              </div>

              {/* Student Mode Controls */}
              <div className="p-4 rounded-lg border border-violet-200 bg-violet-50/40 space-y-3">
                <label className="flex items-center gap-2 text-xs font-semibold text-[#1E1B4B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={studentVerified}
                    onChange={(e) => setStudentVerified(e.target.checked)}
                    className="accent-[#6D28D9]"
                  />
                  <GraduationCap className="w-4 h-4 text-[#6D28D9]" />
                  Verified Student Mode (match gigs around class timetable)
                </label>
                {studentVerified && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={universityName}
                      onChange={(e) => setUniversityName(e.target.value)}
                      placeholder="University (e.g. UT Austin)"
                      className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#6D28D9]"
                    />
                    <input
                      type="text"
                      value={classSchedule}
                      onChange={(e) => setClassSchedule(e.target.value)}
                      placeholder="Free windows (e.g. Tue/Thu PM)"
                      className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#6D28D9]"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Resume Summary
                </label>
                <textarea
                  rows={3}
                  value={resumeSummary}
                  onChange={(e) => setResumeSummary(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Resume / Portfolio Link
                </label>
                <input
                  type="url"
                  value={resumeUrl}
                  onChange={(e) => setResumeUrl(e.target.value)}
                  placeholder="https://"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
                />
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Company Name
                  </label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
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
                  Company Bio
                </label>
                <textarea
                  rows={3}
                  value={companyBio}
                  onChange={(e) => setCompanyBio(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Company Website
                </label>
                <input
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://"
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

          {accountType === 'worker' && (
            <div className="p-4 rounded-lg border border-violet-200 bg-violet-50/40 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#1E1B4B] flex items-center gap-1.5">
                    <BadgeCheck className="w-4 h-4 text-[#6D28D9]" />
                    Verified Skill Badges
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Pass a 2-minute assessment to prove skills to employers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenSkillQuiz}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1E1B4B] bg-[#FACC15] hover:bg-[#FDE047] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Award className="w-3.5 h-3.5" />
                  Take Skill Quiz
                </button>
              </div>

              {(profile.verifiedSkills || []).length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {(profile.verifiedSkills || []).map((badge) => (
                    <span
                      key={badge}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#1E1B4B] bg-white border border-violet-200 rounded-md"
                    >
                      <BadgeCheck className="w-3.5 h-3.5 text-[#6D28D9]" />
                      {badge}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  No verified badges yet. Complete a quick quiz to earn your first badge.
                </p>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Avatar Portrait
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              {PRESET_AVATARS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setPhotoUrl(preset.url)}
                  className={`flex items-center gap-2 p-1.5 pr-3 rounded-lg border text-xs cursor-pointer ${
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
                  <span>{preset.label.split(' ')[0]}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between gap-4">
            <span className="text-xs text-emerald-700 font-medium">{saveMessage}</span>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {isSaving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>

      {/* Right: Ratings, Reviews & Employer Recommendations */}
      <div className="lg:col-span-5 space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-base font-bold font-display text-[#1E1B4B]">
                Ratings & Verified Reviews
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Earned automatically after completed gigs.
              </p>
            </div>
            <div className="flex items-center gap-1.5 font-mono font-semibold text-lg text-[#1E1B4B] tabular-nums">
              <Star className="w-5 h-5 fill-[#FACC15] text-[#F59E0B]" />
              {avgRating}
            </div>
          </div>

          {reviews.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              Complete a gig ticket to earn your first verified rating and review.
            </p>
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 bg-violet-50/35 border border-slate-200 rounded-lg space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1E1B4B]">
                      {rev.reviewerName}
                    </span>
                    <span className="font-mono font-semibold text-[#1E1B4B] tabular-nums">
                      {rev.rating}.0 ★
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{rev.comment}</p>
                  <div className="text-[11px] font-mono text-slate-400">
                    {rev.ticketCode} · {rev.gigTitle}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Employer Recommendations */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-base font-bold font-display text-[#1E1B4B] flex items-center gap-2">
                <Quote className="w-4 h-4 text-[#6D28D9]" />
                Employer Recommendations
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Written endorsements from past hiring managers.
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-[#6D28D9] tabular-nums">
              {recommendations.length}
            </span>
          </div>

          {recommendations.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">
              No written endorsements yet. Employers can endorse your profile when reviewing completed gigs.
            </p>
          ) : (
            <div className="space-y-3">
              {recommendations.map((rec) => (
                <div
                  key={rec.id}
                  className="p-4 bg-amber-50/40 border border-amber-200/80 rounded-lg space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#1E1B4B]">
                      {rec.employerName} · {rec.companyName}
                    </span>
                    <span className="font-medium text-[#6D28D9]">
                      {rec.highlightTag}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    “{rec.endorsement}”
                  </p>
                  {rec.gigTitle && (
                    <div className="text-[11px] text-slate-500">{rec.gigTitle}</div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
