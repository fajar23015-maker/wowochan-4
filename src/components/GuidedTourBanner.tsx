import React from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Language, TRANSLATIONS } from '../i18n/translations';
import { GUIDED_TOUR_STAGES } from '../simulation/guidedTour';

interface GuidedTourBannerProps {
  active: boolean;
  stageIndex: number;
  language: Language;
  onJumpStage: (index: number) => void;
  onExitTour: () => void;
}

export const GuidedTourBanner: React.FC<GuidedTourBannerProps> = ({
  active,
  stageIndex,
  language,
  onJumpStage,
  onExitTour,
}) => {
  if (!active) return null;

  const safeIndex = Math.max(0, Math.min(GUIDED_TOUR_STAGES.length - 1, stageIndex));
  const stage = GUIDED_TOUR_STAGES[safeIndex];
  const prevIndex = (safeIndex - 1 + GUIDED_TOUR_STAGES.length) % GUIDED_TOUR_STAGES.length;
  const nextIndex = (safeIndex + 1) % GUIDED_TOUR_STAGES.length;
  const strings = TRANSLATIONS[language].tour;

  const title = language === 'id' ? stage.titleId : stage.title;
  const subtitle = language === 'id' ? stage.subtitleId : stage.subtitle;

  return (
    <aside
      aria-label="Guided tour narration"
      data-testid="guided-tour-banner"
      className="pointer-events-auto w-[min(760px,92vw)] rounded-lg border border-amber-500/45 bg-[#0d131cf2] px-4 py-2.5 shadow-2xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="rounded border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 font-mono-tabular text-[11px] font-semibold tracking-wide text-amber-300 uppercase">
            {strings.stagePrefix} {stage.stageNumber} / {GUIDED_TOUR_STAGES.length}
          </span>
          <h2 className="font-display text-sm font-semibold text-slate-50 sm:text-base">
            {title}
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onJumpStage(prevIndex)}
            aria-label={strings.prevAria}
            className="rounded border border-slate-700 bg-slate-800/90 p-1 text-slate-300 transition-colors hover:bg-slate-700 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <div className="flex items-center gap-1 px-1" role="tablist" aria-label="Tour stages">
            {GUIDED_TOUR_STAGES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={idx === safeIndex}
                aria-label={`${strings.stagePrefix} ${s.stageNumber}: ${
                  language === 'id' ? s.titleId : s.title
                }`}
                onClick={() => onJumpStage(idx)}
                className={`h-1.5 rounded-sm transition-all focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  idx === safeIndex
                    ? 'w-6 bg-amber-400'
                    : 'w-2.5 bg-slate-600 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => onJumpStage(nextIndex)}
            aria-label={strings.nextAria}
            className="rounded border border-slate-700 bg-slate-800/90 p-1 text-slate-300 transition-colors hover:bg-slate-700 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onExitTour}
            aria-label={strings.exit}
            className="ml-1 flex items-center gap-1 rounded border border-slate-700 bg-slate-800/90 px-2 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:bg-slate-700 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <X className="h-3 w-3" aria-hidden="true" />
            <span>{strings.exit}</span>
          </button>
        </div>
      </div>

      <p className="mt-1.5 text-xs leading-relaxed text-slate-200 sm:text-[13px]">
        {subtitle}
      </p>
    </aside>
  );
};
