import React from 'react';
import { EVENT_SCENE_IMG } from '../data/showcaseData';

interface HowItWorksSectionProps {
  onJoinAsEmployer: () => void;
  onJoinAsWorker: () => void;
}

export const HowItWorksSection: React.FC<HowItWorksSectionProps> = ({
  onJoinAsEmployer,
  onJoinAsWorker,
}) => {
  const steps = [
    {
      num: '01.',
      title: 'Post with templates or instant-book open slots',
      desc: 'Employers pick a 30-second template like “Event photographer, 4 hours” or directly book a worker’s open time slot—no waiting on slow interview pipelines.',
    },
    {
      num: '02.',
      title: 'Hold funds in escrow-lite & verify arrival',
      desc: 'Funds are held in escrow-lite upon selection. On-site workers confirm arrival with a 4-digit check-in code so attendance is verified from minute one.',
    },
    {
      num: '03.',
      title: 'Check out, release payout & rebook in one tap',
      desc: 'Check-out automatically marks completion, releases escrow, triggers two-way reviews, and enables 1-tap rebooking for repeat gigs.',
    },
  ];

  return (
    <section className="space-y-12 py-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs font-mono font-semibold text-[#6D28D9] mb-2">
              Fast Hiring Protocol
            </p>
            <h2 className="text-3xl font-bold font-display text-[#1E1B4B] leading-tight text-balance mb-4">
              Built for work that finishes this week, not next quarter.
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed mb-8">
              InstantGig blends service-style instant booking, student-friendly schedules, escrow-lite trust, and 1-tap rebooking so teams and workers get results today.
            </p>

            <div className="space-y-6">
              {steps.map((step) => (
                <div key={step.num} className="flex gap-4">
                  <span className="font-mono text-sm font-semibold text-[#6D28D9] tabular-nums shrink-0 pt-0.5">
                    {step.num}
                  </span>
                  <div>
                    <h3 className="text-base font-semibold font-display text-[#1E1B4B]">
                      {step.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed mt-1">
                      {step.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-8 mt-8 border-t border-slate-200 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onJoinAsEmployer}
              className="px-4 py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg cursor-pointer"
            >
              Hire for a Short Gig
            </button>
            <button
              type="button"
              onClick={onJoinAsWorker}
              className="px-4 py-2.5 text-sm font-semibold text-[#1E1B4B] bg-[#FACC15] hover:bg-[#FDE047] rounded-lg cursor-pointer"
            >
              Start Working as Talent
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 relative rounded-xl overflow-hidden border border-slate-200 min-h-[340px]">
          <img
            src={EVENT_SCENE_IMG}
            alt="Event coordinators managing pop-up registration and check-in"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1E1B4B]/85 via-[#1E1B4B]/25 to-transparent flex flex-col justify-end p-7 text-white">
            <div className="text-xs font-mono text-[#FDE047] mb-1">
              Instant-Book · Check-In Codes · Escrow-Lite
            </div>
            <div className="text-lg font-semibold font-display">
              From weekend pop-up crews to 3-day Figma and code sprints
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
