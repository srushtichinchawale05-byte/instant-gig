import React, { useState } from 'react';
import { Award, BadgeCheck, CheckCircle2, Clock, X } from 'lucide-react';
import { SKILL_ASSESSMENTS } from '../data/showcaseData';
import { awardVerifiedSkillBadge } from '../services/firestoreService';
import type { Profile, SkillAssessment } from '../types/instantgig';

interface SkillAssessmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  workerProfile: Profile | null;
  onBadgeEarned: (badgeName: string) => void;
}

export const SkillAssessmentModal: React.FC<SkillAssessmentModalProps> = ({
  isOpen,
  onClose,
  workerProfile,
  onBadgeEarned,
}) => {
  const [selectedQuiz, setSelectedQuiz] = useState<SkillAssessment | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen || !workerProfile) return null;

  const verifiedList = workerProfile.verifiedSkills || [];

  const handleStartQuiz = (quiz: SkillAssessment) => {
    setSelectedQuiz(quiz);
    setAnswers({});
    setSubmitted(false);
    setErrorMsg('');
  };

  const correctCount = selectedQuiz
    ? selectedQuiz.questions.reduce(
        (count, q, idx) => (answers[idx] === q.correctIndex ? count + 1 : count),
        0
      )
    : 0;
  const passed = selectedQuiz ? correctCount >= 2 : false;

  const handleSubmitQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQuiz) return;

    if (Object.keys(answers).length < selectedQuiz.questions.length) {
      setErrorMsg('Please answer all 3 questions before grading.');
      return;
    }

    setErrorMsg('');
    setSubmitted(true);

    const score = selectedQuiz.questions.reduce(
      (count, q, idx) => (answers[idx] === q.correctIndex ? count + 1 : count),
      0
    );

    if (score >= 2 && !verifiedList.includes(selectedQuiz.badgeName)) {
      setIsSaving(true);
      try {
        await awardVerifiedSkillBadge(
          workerProfile.userId,
          verifiedList,
          workerProfile.skills || [],
          selectedQuiz.badgeName
        );
        onBadgeEarned(selectedQuiz.badgeName);
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to save verified skill badge.'
        );
      } finally {
        setIsSaving(false);
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="skill-assessment-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl my-8 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-violet-50/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[#6D28D9]" />
            <div>
              <h2
                id="skill-assessment-title"
                className="text-base font-bold font-display text-[#1E1B4B]"
              >
                {selectedQuiz ? selectedQuiz.title : 'Verified Skill Assessments'}
              </h2>
              <p className="text-xs text-slate-600">
                {selectedQuiz
                  ? `Pass 2 of 3 questions to earn your verified ${selectedQuiz.badgeName} badge`
                  : 'Complete a 2-minute quiz to earn a verified-skill badge on your profile'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedQuiz(null);
              onClose();
            }}
            aria-label="Close skill assessment modal"
            className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {!selectedQuiz ? (
            <div className="space-y-3">
              {SKILL_ASSESSMENTS.map((quiz) => {
                const alreadyEarned = verifiedList.some(
                  (v) => v.toLowerCase() === quiz.badgeName.toLowerCase()
                );

                return (
                  <div
                    key={quiz.id}
                    className="p-4 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-violet-300 transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                        <span>{quiz.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                          <Clock className="w-3 h-3" />
                          {quiz.estimatedMinutes} min
                        </span>
                        {alreadyEarned && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                              <BadgeCheck className="w-3.5 h-3.5" />
                              Badge Earned
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="text-sm font-bold font-display text-[#1E1B4B]">
                        {quiz.title}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleStartQuiz(quiz)}
                      className={`px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        alreadyEarned
                          ? 'bg-violet-50 text-[#6D28D9] hover:bg-violet-100'
                          : 'bg-[#6D28D9] text-white hover:bg-[#5B21B6]'
                      }`}
                    >
                      {alreadyEarned ? 'Retake Quiz' : `Verify ${quiz.badgeName}`}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <form onSubmit={handleSubmitQuiz} className="space-y-5">
              {errorMsg && (
                <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-700">
                  {errorMsg}
                </div>
              )}

              {submitted && (
                <div
                  className={`p-4 rounded-xl border ${
                    passed
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 font-semibold text-sm">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      {passed
                        ? `Passed (${correctCount}/3)! Verified "${selectedQuiz.badgeName}" badge is active on your profile.`
                        : `Scored ${correctCount}/3. Review the explanations below and try again.`}
                    </div>
                    <span className="font-mono text-xs font-bold tabular-nums">
                      {correctCount}/3
                    </span>
                  </div>
                </div>
              )}

              <div className="space-y-5">
                {selectedQuiz.questions.map((q, qIdx) => {
                  const chosen = answers[qIdx];
                  return (
                    <div
                      key={q.prompt}
                      className="p-4 border border-slate-200 rounded-xl space-y-3 bg-slate-50/40"
                    >
                      <div className="text-sm font-semibold text-[#1E1B4B]">
                        {qIdx + 1}. {q.prompt}
                      </div>

                      <div className="space-y-2">
                        {q.options.map((opt, oIdx) => {
                          const isSelected = chosen === oIdx;
                          const isCorrect = oIdx === q.correctIndex;

                          let stateStyle =
                            'bg-white border-slate-200 text-slate-700 hover:border-violet-300';
                          if (submitted) {
                            if (isCorrect) {
                              stateStyle =
                                'bg-emerald-50 border-emerald-300 text-emerald-900 font-medium';
                            } else if (isSelected && !isCorrect) {
                              stateStyle = 'bg-red-50 border-red-300 text-red-800';
                            }
                          } else if (isSelected) {
                            stateStyle =
                              'bg-violet-50 border-[#6D28D9] text-[#1E1B4B] font-medium';
                          }

                          return (
                            <button
                              key={opt}
                              type="button"
                              disabled={submitted}
                              onClick={() =>
                                setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                              }
                              className={`w-full text-left px-3.5 py-2.5 text-xs border rounded-lg transition-colors cursor-pointer disabled:cursor-default ${stateStyle}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>

                      {submitted && (
                        <p className="text-xs text-slate-600 pt-1">
                          {q.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedQuiz(null);
                    setSubmitted(false);
                    setErrorMsg('');
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-[#1E1B4B] cursor-pointer"
                >
                  Back to Assessments
                </button>

                {!submitted ? (
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg cursor-pointer disabled:opacity-60"
                  >
                    {isSaving ? 'Verifying...' : 'Submit & Earn Badge'}
                  </button>
                ) : passed ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedQuiz(null);
                      onClose();
                    }}
                    className="px-5 py-2.5 text-sm font-semibold text-[#1E1B4B] bg-[#FACC15] hover:bg-[#FDE047] rounded-lg cursor-pointer"
                  >
                    Done
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleStartQuiz(selectedQuiz)}
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg cursor-pointer"
                  >
                    Retry Quiz
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
