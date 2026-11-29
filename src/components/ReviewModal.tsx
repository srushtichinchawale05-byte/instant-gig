import React, { useState } from 'react';
import { Award, Star, X } from 'lucide-react';
import { ENDORSEMENT_HIGHLIGHT_TAGS } from '../data/showcaseData';
import { createRecommendation, submitMutualReview } from '../services/firestoreService';
import type { Application, Profile } from '../types/instantgig';

interface ReviewModalProps {
  application: Application | null;
  reviewerProfile: Profile | null;
  onClose: () => void;
  onSubmitted: () => void;
}

export const ReviewModal: React.FC<ReviewModalProps> = ({
  application,
  reviewerProfile,
  onClose,
  onSubmitted,
}) => {
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState('');
  const [alsoRecommend, setAlsoRecommend] = useState(true);
  const [highlightTag, setHighlightTag] = useState<string>(ENDORSEMENT_HIGHLIGHT_TAGS[0]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!application || !reviewerProfile) return null;

  const isEmployer = reviewerProfile.accountType === 'employer';
  const targetUserId = isEmployer ? application.workerId : application.employerId;
  const targetName = isEmployer ? application.workerName : application.companyName;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (comment.trim().length < 3) {
      setErrorMsg('Please write a brief review comment.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');
    try {
      await submitMutualReview({
        application,
        reviewerProfile,
        targetUserId,
        rating,
        comment: comment.trim(),
      });
      if (isEmployer && alsoRecommend && comment.trim().length >= 10) {
        await createRecommendation({
          workerId: application.workerId,
          employerProfile: reviewerProfile,
          gigId: application.gigId,
          gigTitle: application.gigTitle,
          highlightTag,
          endorsement: comment.trim(),
        });
      }
      setComment('');
      onSubmitted();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit review.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-violet-50/40 flex items-center justify-between">
          <div>
            <h2 id="review-modal-title" className="text-base font-bold font-display text-[#1E1B4B]">
              Rate & Review {targetName}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {application.ticketCode} · {application.gigTitle}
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

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {errorMsg && (
            <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">
              Rating (1 to 5 stars)
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`Rate ${star} stars`}
                  className="p-1.5 rounded-lg border border-slate-200 hover:border-[#FACC15] transition-colors cursor-pointer"
                >
                  <Star
                    className={`w-5 h-5 ${
                      star <= rating
                        ? 'fill-[#FACC15] text-[#F59E0B]'
                        : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
              <span className="ml-2 text-sm font-mono font-semibold text-[#1E1B4B] tabular-nums">
                {rating}.0 / 5.0
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Review Feedback
            </label>
            <textarea
              rows={3}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={
                isEmployer
                  ? 'How was communication, speed, and quality of completion?'
                  : 'How clear were the requirements and escrow sign-off?'
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#6D28D9]"
            />
          </div>

          {isEmployer && (
            <div className="p-3.5 rounded-lg border border-violet-200 bg-violet-50/40 space-y-2.5">
              <label className="flex items-center gap-2 text-xs font-semibold text-[#1E1B4B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={alsoRecommend}
                  onChange={(e) => setAlsoRecommend(e.target.checked)}
                  className="accent-[#6D28D9]"
                />
                <Award className="w-4 h-4 text-[#6D28D9]" />
                Feature as a written Employer Recommendation on {application.workerName.split(' ')[0]}’s profile
              </label>

              {alsoRecommend && (
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Endorsement Highlight (minimum 10 characters above)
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
              )}
            </div>
          )}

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
              {isSubmitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
