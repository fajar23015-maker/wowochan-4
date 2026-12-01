import React from 'react';
import { Language } from '../i18n/translations';
import { SCENE_LABEL_ANCHORS } from '../simulation/sceneLabels';

interface ComponentLabelsOverlayProps {
  visible: boolean;
  language: Language;
  registerLabelRef: (id: string, el: HTMLDivElement | null) => void;
}

export const ComponentLabelsOverlay: React.FC<ComponentLabelsOverlayProps> = ({
  visible,
  language,
  registerLabelRef,
}) => {
  if (!visible) return null;

  return (
    <div
      aria-label="3D Component Callout Labels"
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
    >
      {SCENE_LABEL_ANCHORS.map((anchor) => (
        <div
          key={anchor.id}
          ref={(el) => registerLabelRef(anchor.id, el)}
          data-testid={`label-${anchor.id}`}
          className="fixed left-0 top-0 flex flex-col items-center opacity-0 transition-opacity duration-150"
          style={{
            transform: 'translate3d(-9999px, -9999px, 0)',
          }}
        >
          <div className="whitespace-nowrap rounded border border-slate-500/80 bg-[#0d141feb] px-2.5 py-1 text-[11px] font-medium tracking-tight text-slate-100 shadow-lg">
            {language === 'id' ? anchor.textId : anchor.text}
          </div>
          <div className="h-3.5 w-px bg-amber-400/80" />
          <div className="h-1.5 w-1.5 rounded-full bg-amber-400" />
        </div>
      ))}
    </div>
  );
};
