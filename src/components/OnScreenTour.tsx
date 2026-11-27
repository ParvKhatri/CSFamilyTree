import React, { useEffect, useState, useRef, useCallback } from 'react';

interface OnScreenTourProps {
  isActive: boolean;
  currentStep: number;
  onStepChange: (step: number) => void;
  onFinish: () => void;
  onSelectNodeMe: () => void;
}

interface StepConfig {
  targetSelector: string;
  titleHi: string;
  descHi: string;
  preferredPlacement: 'top' | 'bottom';
  padding: number;
  isRound?: boolean;
}

const TOUR_STEPS: StepConfig[] = [
  {
    targetSelector: '[data-tour="node-me"]',
    titleHi: "१. आपका कार्ड",
    descHi: "कार्ड पर १ बार क्लिक करें।",
    preferredPlacement: 'bottom',
    padding: 6,
    isRound: false,
  },
  {
    targetSelector: '[data-tour="top-plus"]',
    titleHi: "२. माता-पिता जोड़ें",
    descHi: "ऊपर (+) बटन दबाकर माता-पिता जोड़ें।",
    preferredPlacement: 'top',
    padding: 6,
    isRound: true,
  },
  {
    targetSelector: '[data-tour="left-plus"]',
    titleHi: "३. भाई-बहन जोड़ें",
    descHi: "दाएं या बाएं (+) दबाकर भाई-बहन जोड़ें।",
    preferredPlacement: 'bottom',
    padding: 6,
    isRound: true,
  },
  {
    targetSelector: '[data-tour="bottom-plus"]',
    titleHi: "४. संतान जोड़ें",
    descHi: "नीचे (+) दबाकर बेटा या बेटी जोड़ें।",
    preferredPlacement: 'bottom',
    padding: 6,
    isRound: true,
  },
  {
    targetSelector: '[data-tour="node-me"]',
    titleHi: "५. प्रोफाइल विवरण खोलें",
    descHi: "कार्ड पर क्लिक करके प्रोफाइल विवरण खोलें।",
    preferredPlacement: 'bottom',
    padding: 6,
    isRound: false,
  },
  {
    targetSelector: '[data-tour="profile-close"]',
    titleHi: "६. प्रोफाइल व विवरण समझें",
    descHi: "यहाँ फोटो, गोत्र व संपूर्ण जानकारी दिखती है। आगे बढ़ने के लिए 'बंद करें (✕)' दबाएं।",
    preferredPlacement: 'bottom',
    padding: 6,
    isRound: false,
  },
  {
    targetSelector: '[data-tour="seek-btn"]',
    titleHi: "७. रिश्तेदार खोजें",
    descHi: "यहाँ क्लिक करके रिश्तेदार खोजें।",
    preferredPlacement: 'bottom',
    padding: 6,
    isRound: false,
  },
  {
    targetSelector: '[data-tour="seek-close"]',
    titleHi: "८. रिश्तेदार सूची व खोज",
    descHi: "यहाँ से रिश्तेदार चुन सकते हैं। आगे बढ़ने के लिए 'रद्द करें (✕)' दबाएं।",
    preferredPlacement: 'top',
    padding: 6,
    isRound: false,
  },
  {
    targetSelector: '[data-tour="settings-btn"]',
    titleHi: "९. सेटिंग्स व एक्सपोर्ट",
    descHi: "यहाँ क्लिक करके सेटिंग्स व एक्सपोर्ट खोलें।",
    preferredPlacement: 'top',
    padding: 6,
    isRound: true,
  },
  {
    targetSelector: '[data-tour="settings-close"]',
    titleHi: "१०. वंशावली शुरू करें",
    descHi: "यहाँ 'Export JSON' द्वारा अपना पारिवारिक डेटा डाउनलोड करके किसी को भी शेयर कर सकते हैं, और इसे अपने मोबाइल में भी आसानी से चला सकते हैं। अब 'बंद करें (✕)' दबाकर वंशावली शुरू करें!",
    preferredPlacement: 'bottom',
    padding: 6,
    isRound: false,
  }
];

const OnScreenTour: React.FC<OnScreenTourProps> = ({ 
  isActive, currentStep, onSelectNodeMe
}) => {
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ top: number; left: number } | null>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const hasCenteredForStep = useRef<number | null>(null);

  const step = TOUR_STEPS[currentStep] || TOUR_STEPS[0];
  const padding = step.padding ?? 6;

  // Center primary node once when step changes to step 0-4
  useEffect(() => {
    if (!isActive) return;
    if (currentStep <= 4 && hasCenteredForStep.current !== currentStep) {
      hasCenteredForStep.current = currentStep;
      onSelectNodeMe();
    }
  }, [isActive, currentStep, onSelectNodeMe]);

  const updatePosition = useCallback(() => {
    if (!isActive) return;

    // Find the visible target element in DOM
    const elements = document.querySelectorAll(step.targetSelector);
    let visibleEl: HTMLElement | null = null;
    for (const el of elements) {
      const r = el.getBoundingClientRect();
      const style = window.getComputedStyle(el);
      if (
        r.width > 0 && 
        r.height > 0 && 
        style.display !== 'none' && 
        style.visibility !== 'hidden' && 
        style.opacity !== '0'
      ) {
        visibleEl = el as HTMLElement;
        break;
      }
    }

    if (!visibleEl) {
      setTargetRect(null);
      return;
    }

    const rect = visibleEl.getBoundingClientRect();
    setTargetRect(rect);

    // Compute Popover coordinates close to the actionable area
    const popWidth = Math.min(290, window.innerWidth - 24);
    const popHeight = tooltipRef.current?.offsetHeight || 120;
    const gap = 8; // Close gap directly to the target

    // Center horizontally relative to target element
    let left = rect.left + rect.width / 2 - popWidth / 2;
    // Keep horizontally within screen bounds with 12px margin
    left = Math.max(12, Math.min(left, window.innerWidth - popWidth - 12));

    let top = 0;

    if (step.preferredPlacement === 'top') {
      const topAttempt = (rect.top - padding) - popHeight - gap;
      if (topAttempt >= 12) {
        top = topAttempt;
      } else {
        top = (rect.bottom + padding) + gap;
      }
    } else {
      const bottomAttempt = (rect.bottom + padding) + gap;
      if (bottomAttempt + popHeight <= window.innerHeight - 12) {
        top = bottomAttempt;
      } else {
        top = (rect.top - padding) - popHeight - gap;
      }
    }

    // Safety bounds clamp so it never overflows screen
    top = Math.max(12, Math.min(top, window.innerHeight - popHeight - 12));

    setTooltipPos({ top, left });
  }, [isActive, step.targetSelector, step.preferredPlacement, padding]);

  useEffect(() => {
    if (!isActive) return;

    updatePosition();
    const interval = setInterval(updatePosition, 100);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      clearInterval(interval);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isActive, updatePosition]);

  if (!isActive) return null;

  // Target cutout coordinates clamped to viewport
  const rx = targetRect ? Math.max(0, targetRect.left - padding) : 0;
  const ry = targetRect ? Math.max(0, targetRect.top - padding) : 0;
  const rw = targetRect ? Math.min(targetRect.width + padding * 2, window.innerWidth - rx) : 0;
  const rh = targetRect ? Math.min(targetRect.height + padding * 2, window.innerHeight - ry) : 0;

  return (
    <div className="fixed inset-0 z-[120] pointer-events-none select-none overflow-hidden animate-fade-in">
      
      {/* If target found: 4 physical blocker panels creating a 100% transparent click-through hole */}
      {targetRect ? (
        <>
          {/* Top Blocker */}
          <div 
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              height: ry,
              backgroundColor: 'rgba(0, 0, 0, 0.6)',
              zIndex: 110,
              pointerEvents: 'auto',
            }}
          />

          {/* Bottom Blocker */}
          <div 
            style={{
              position: 'fixed',
              top: ry + rh,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.6)',
              zIndex: 110,
              pointerEvents: 'auto',
            }}
          />

          {/* Left Blocker */}
          <div 
            style={{
              position: 'fixed',
              top: ry,
              left: 0,
              width: rx,
              height: rh,
              backgroundColor: 'rgba(0, 0, 0, 0.6)',
              zIndex: 110,
              pointerEvents: 'auto',
            }}
          />

          {/* Right Blocker */}
          <div 
            style={{
              position: 'fixed',
              top: ry,
              left: rx + rw,
              right: 0,
              height: rh,
              backgroundColor: 'rgba(0, 0, 0, 0.6)',
              zIndex: 110,
              pointerEvents: 'auto',
            }}
          />

          {/* Target Spotlight Ring (Purely visual outline, clicks pass directly through into target!) */}
          <div 
            style={{
              position: 'fixed',
              top: ry,
              left: rx,
              width: rw,
              height: rh,
              borderRadius: step.isRound ? '9999px' : '10px',
              pointerEvents: 'none',
              zIndex: 115,
            }}
            className="border-2 sm:border-[3px] border-amber-400 shadow-[0_0_22px_rgba(251,191,36,0.95)] animate-pulse"
          />
        </>
      ) : (
        /* Fallback dark overlay while element loads */
        <div 
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            zIndex: 110,
            pointerEvents: 'auto',
          }}
        />
      )}

      {/* Floating Concise Tooltip / Popover (Positioned dynamically next to target) */}
      {tooltipPos && (
        <div 
          ref={tooltipRef}
          style={{
            position: 'fixed',
            top: tooltipPos.top,
            left: tooltipPos.left,
            width: Math.min(300, window.innerWidth - 32),
            zIndex: 125,
          }}
          className="parchment-card pointer-events-auto border-2 border-[#8b5a2b] shadow-2xl p-3 sm:p-3.5 text-[#4a2e12] animate-pop-in"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#8b5a2b]/30 pb-1 mb-1.5">
            <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-[#8b5a2b]">
              चरण {currentStep + 1} / {TOUR_STEPS.length}
            </span>
          </div>

          {/* Title */}
          <h4 className="text-xs sm:text-sm font-black text-[#4a2e12] leading-snug">
            {step.titleHi}
          </h4>

          {/* Concise Single Description */}
          <p className="text-[11px] sm:text-xs text-[#4a2e12] font-semibold mt-1 bg-[#f4ecd8] px-2 py-1.5 rounded border border-[#8b5a2b]/20 leading-relaxed">
            {step.descHi}
          </p>
        </div>
      )}

    </div>
  );
};

export default OnScreenTour;
