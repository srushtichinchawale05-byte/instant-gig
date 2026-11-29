import React, { useEffect, useState } from 'react';
import {
  BadgeCheck,
  ExternalLink,
  GraduationCap,
  Quote,
  RefreshCw,
  Star,
  X,
} from 'lucide-react';
import {
  ENDORSEMENT_HIGHLIGHT_TAGS,
  SHOWCASE_PROFILES,
  SHOWCASE_RECOMMENDATIONS,
  SHOWCASE_REVIEWS,
} from '../data/showcaseData';
import {
  createRecommendation,
  fetchProfile,
  subscribeToUserReviews,
  subscribeToWorkerRecommendations,
} from '../services/firestoreService';
import type {
  Application,
  Profile,
  Recommendation,
  Review,
} from '../types/instantgig';

interface ProfileInspectModalProps {
  userId: string | null;
  currentUserProfile?: Profile | null;
  pastApplicationWithWorker?: Application;
  onRebookWorker?: (app: Application) => Promise<void>;
  onClose: () => void;
}

export const ProfileInspectModal: React.FC<ProfileInspectModalProps> = ({
  userId,
  currentUserProfile,
  pastApplicationWithWorker,
  onRebookWorker,
  onClose,
}) => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Endorsement composer for Employers inspecting a Worker
  const [showEndorseForm, setShowEndorseForm] = useState(false);
  const [highlightTag, setHighlightTag] = useState<string>(ENDORSEMENT_HIGHLIGHT_TAGS[0]);
  const [endorsementText, setEndorsementText] = useState('');
  const [isSavingEndorsement, setIsSavingEndorsement] = useState(false);
  const [endorseError, setEndorseError] = useState('');
  const [isRebooking, setIsRebooking] = useState(false);

  useEffect(() => {
    setShowEndorseForm(false);
    setEndorsementText('');
    setEndorseError('');

    if (!userId) {
      setProfile(null);
      setReviews([]);
      setRecommendations([]);
      return;
    }

    if (SHOWCASE_PROFILES[userId]) {
      setProfile(SHOWCASE_PROFILES[userId]);
      setReviews(SHOWCASE_REVIEWS.filter((r) => r.targetUserId === userId));
      setRecommendations(
        SHOWCASE_RECOMMENDATIONS.filter((rec) => rec.workerId === userId)
      );
      return;
    }

    let active = true;
    setIsLoading(true);
    fetchProfile(userId)
      .then((p) => {
        if (active) setProfile(p);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    const unsubReviews = subscribeToUserReviews(userId, (revList) => {
      if (active) setReviews(revList);
    });
    const unsubRecs = subscribeToWorkerRecommendations(userId, (recList) => {
      if (active) setRecommendations(recList);
    });

    return () => {
      active = false;
      unsubReviews();
      unsubRecs();
    };
  }, [userId]);

  if (!userId) return null;

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
      : profile && profile.ratingCount > 0
        ? profile.ratingAvg.toFixed(1)
        : 'New';

  const totalReviews = reviews.length > 0 ? reviews.length : profile?.ratingCount || 0;

  const canEndorse =
    Boolean(currentUserProfile) &&
    currentUserProfile?.accountType === 'employer' &&
    profile?.accountType === 'worker' &&
    currentUserProfile.userId !== profile.userId &&
    !SHOWCASE_PROFILES[profile.userId];

  const handleSubmitEndorsement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserProfile || !profile) return;
    if (endorsementText.trim().length < 10) {
      setEndorseError('Please write at least 10 characters for your recommendation.');
      return;
    }

    setIsSavingEndorsement(true);
    setEndorseError('');
    try {
      await createRecommendation({
        workerId: profile.userId,
        employerProfile: currentUserProfile,
        gigId: pastApplicationWithWorker?.gigId,
        gigTitle: pastApplicationWithWorker?.gigTitle,
        highlightTag,
        endorsement: endorsementText.trim(),
      });
      setEndorsementText('');
      setShowEndorseForm(false);
    } catch (err) {
      setEndorseError(
        err instanceof Error ? err.message : 'Unable to publish recommendation.'
      );
    } finally {
      setIsSavingEndorsement(false);
    }
  };

  const handleRebookShortcut = async () => {
    if (!pastApplicationWithWorker || !onRebookWorker) return;
    setIsRebooking(true);
    try {
      await onRebookWorker(pastApplicationWithWorker);
      onClose();
    } finally {
      setIsRebooking(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="inspect-profile-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg my-8 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-violet-50/40 flex items-center justify-between">
          <span className="text-xs font-medium text-slate-600">
            Lean Profile Inspection
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 max-h-[80vh] overflow-y-auto">
          {isLoading ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Loading profile...
            </div>
          ) : !profile ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Profile details are unavailable.
            </div>
          ) : (
            <div className="space-y-5">
              {/* Worked Together Before Repeat-Hire Shortcut */}
              {pastApplicationWithWorker && onRebookWorker && (
                <div className="p-3.5 rounded-lg bg-[#FEF08A]/70 border border-amber-300 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#1E1B4B]">
                      Worked together before · {pastApplicationWithWorker.ticketCode}
                    </div>
                    <div className="text-[11px] text-slate-700 truncate">
                      {pastApplicationWithWorker.gigTitle}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isRebooking}
                    onClick={handleRebookShortcut}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className="w-3 h-3" />
                    {isRebooking
                      ? 'Rebooking...'
                      : `Rebook ${profile.displayName.split(' ')[0]}`}
                  </button>
                </div>
              )}

              <div className="flex items-start gap-4">
                {profile.photoUrl ? (
                  <img
                    src={profile.photoUrl}
                    alt={profile.displayName}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-violet-100 border border-violet-200 flex items-center justify-center text-lg font-bold font-display text-[#1E1B4B] shrink-0">
                    {profile.displayName.charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="text-xs text-slate-500 capitalize">
                    {profile.accountType} · {profile.location}
                  </div>
                  <h2
                    id="inspect-profile-title"
                    className="text-xl font-bold font-display text-[#1E1B4B] truncate"
                  >
                    {profile.accountType === 'employer' && profile.companyName
                      ? profile.companyName
                      : profile.displayName}
                  </h2>
                  <p className="text-sm text-slate-600 mt-0.5">{profile.headline}</p>
                  <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-700 font-mono tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-[#FACC15] text-[#F59E0B]" />
                      <span className="font-semibold">{avgRating}</span>
                      <span className="text-slate-400">
                        ({totalReviews} {totalReviews === 1 ? 'review' : 'reviews'})
                      </span>
                    </span>
                    {profile.studentVerified && (
                      <span className="inline-flex items-center gap-1 font-sans text-xs font-semibold text-[#6D28D9]">
                        <GraduationCap className="w-3.5 h-3.5" />
                        Verified Student{profile.universityName ? ` · ${profile.universityName}` : ''}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {profile.accountType === 'worker' ? (
                <div className="space-y-3 pt-2 border-t border-slate-100 text-sm">
                  {profile.education && (
                    <div>
                      <div className="text-xs font-medium text-slate-500">Education</div>
                      <div className="text-slate-800 mt-0.5">{profile.education}</div>
                    </div>
                  )}
                  {profile.classSchedule && (
                    <div>
                      <div className="text-xs font-medium text-slate-500">Class Schedule Fit</div>
                      <div className="text-slate-800 mt-0.5">{profile.classSchedule}</div>
                    </div>
                  )}
                  {profile.availability && (
                    <div>
                      <div className="text-xs font-medium text-slate-500">Availability</div>
                      <div className="text-slate-800 mt-0.5">{profile.availability}</div>
                    </div>
                  )}
                  {profile.resumeSummary && (
                    <div>
                      <div className="text-xs font-medium text-slate-500">Resume Summary</div>
                      <p className="text-slate-600 leading-relaxed mt-0.5">
                        {profile.resumeSummary}
                      </p>
                    </div>
                  )}
                  {profile.resumeUrl && (
                    <a
                      href={profile.resumeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D28D9] hover:underline"
                    >
                      View Portfolio / Resume <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              ) : (
                <div className="space-y-3 pt-2 border-t border-slate-100 text-sm">
                  {profile.industry && (
                    <div>
                      <div className="text-xs font-medium text-slate-500">Industry</div>
                      <div className="text-slate-800 mt-0.5">{profile.industry}</div>
                    </div>
                  )}
                  {profile.companyBio && (
                    <div>
                      <div className="text-xs font-medium text-slate-500">About Company</div>
                      <p className="text-slate-600 leading-relaxed mt-0.5">
                        {profile.companyBio}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Verified Skill Badges + Skills */}
              {((profile.verifiedSkills && profile.verifiedSkills.length > 0) ||
                profile.skills.length > 0) && (
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  {profile.verifiedSkills && profile.verifiedSkills.length > 0 && (
                    <div>
                      <div className="text-xs font-medium text-slate-500 mb-1.5">
                        Verified Skill Assessments
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {profile.verifiedSkills.map((badge) => (
                          <span
                            key={badge}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#1E1B4B] bg-violet-50 border border-violet-200 rounded-md"
                          >
                            <BadgeCheck className="w-3.5 h-3.5 text-[#6D28D9]" />
                            {badge}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {profile.skills.length > 0 && (
                    <div>
                      <div className="text-xs font-medium text-slate-500 mb-1">
                        Skills
                      </div>
                      <p className="text-xs text-slate-800 font-medium">
                        {profile.skills.join(' · ')}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Employer Recommendations */}
              {profile.accountType === 'worker' && (
                <div className="pt-3 border-t border-slate-200 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[#1E1B4B] flex items-center gap-1.5">
                      <Quote className="w-3.5 h-3.5 text-[#6D28D9]" />
                      Employer Recommendations ({recommendations.length})
                    </h3>

                    {canEndorse && (
                      <button
                        type="button"
                        onClick={() => setShowEndorseForm((prev) => !prev)}
                        className="text-xs font-semibold text-[#6D28D9] hover:underline cursor-pointer"
                      >
                        {showEndorseForm ? 'Cancel' : '+ Write Endorsement'}
                      </button>
                    )}
                  </div>

                  {showEndorseForm && (
                    <form
                      onSubmit={handleSubmitEndorsement}
                      className="p-3.5 rounded-lg bg-violet-50/50 border border-violet-200 space-y-2.5"
                    >
                      {endorseError && (
                        <p className="text-xs text-red-700">{endorseError}</p>
                      )}
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Strength Highlight
                        </label>
                        <select
                          value={highlightTag}
                          onChange={(e) => setHighlightTag(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#6D28D9]"
                        >
                          {ENDORSEMENT_HIGHLIGHT_TAGS.map((tag) => (
                            <option key={tag} value={tag}>
                              {tag}
                            </option>
                          ))}
                        </select>
                      </div>
                      <textarea
                        rows={2}
                        required
                        value={endorsementText}
                        onChange={(e) => setEndorsementText(e.target.value)}
                        placeholder={`Write a short recommendation for ${profile.displayName}...`}
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#6D28D9]"
                      />
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={isSavingEndorsement}
                          className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg cursor-pointer disabled:opacity-60"
                        >
                          {isSavingEndorsement ? 'Saving...' : 'Publish Endorsement'}
                        </button>
                      </div>
                    </form>
                  )}

                  {recommendations.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No employer endorsements yet.
                    </p>
                  ) : (
                    <div className="space-y-2.5 max-h-40 overflow-y-auto pr-1">
                      {recommendations.map((rec) => (
                        <div
                          key={rec.id}
                          className="p-3 bg-amber-50/40 border border-amber-200/80 rounded-lg space-y-1"
                        >
                          <div className="flex items-center justify-between text-xs">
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
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Reviews List */}
              <div className="pt-3 border-t border-slate-200">
                <h3 className="text-xs font-semibold text-[#1E1B4B] mb-3">
                  Verified Gig Reviews ({reviews.length})
                </h3>
                {reviews.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No completed gig reviews yet.
                  </p>
                ) : (
                  <div className="space-y-3 max-h-40 overflow-y-auto pr-1">
                    {reviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="p-3 bg-violet-50/35 border border-slate-200 rounded-lg"
                      >
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-semibold text-[#1E1B4B]">
                            {rev.reviewerName}
                          </span>
                          <span className="font-mono font-semibold text-[#1E1B4B] tabular-nums">
                            {rev.rating}.0 ★
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {rev.comment}
                        </p>
                        <div className="text-[11px] text-slate-400 mt-1 font-mono">
                          {rev.ticketCode} · {rev.gigTitle}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
