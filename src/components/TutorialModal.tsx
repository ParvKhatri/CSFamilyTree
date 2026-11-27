import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../LanguageContext';
import { t } from '../i18n';

interface TutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ScreenshotStep {
  image: string;
  badge: string;
  titleHi: string;
  stepNumber: string;
  instructionHi: string;
  detailsHi: string[];
  arrowOverlay: {
    text: string;
    positionClass: string; // Tailwind placement
    direction: 'up' | 'down' | 'left' | 'right' | 'tap';
  };
}

const stepsData: ScreenshotStep[] = [
  {
    image: '/tutorial/step1.png',
    badge: 'चरण १: मुख्य कार्ड (You / आप)',
    stepNumber: '१ / ५',
    titleHi: 'शुरुआत: आपका अपना कार्ड (You / Me Node)',
    instructionHi: 'मोबाइल स्क्रीन पर सबसे पहले आपका अपना कार्ड "Me (आप)" दिखाई देगा।',
    detailsHi: [
      'यह आपके पूरे परिवार का मूल केंद्र (Anchor) है।',
      'अपने कार्ड पर एक बार टैप (क्लिक) करें ताकि रिश्ते जोड़ने वाले चारों (+) बटन प्रकट हो जाएं।',
      'कार्ड पर २ बार क्लिक करने से आपका पूरा विवरण और फोटो खुल जाएगी।'
    ],
    arrowOverlay: {
      text: '👆 इस "Me" कार्ड पर टैप (क्लिक) करें',
      positionClass: 'top-[48%] left-1/2 -translate-x-1/2 -translate-y-1/2',
      direction: 'tap'
    }
  },
  {
    image: '/tutorial/step2.png',
    badge: 'चरण २: रिश्तेदार जोड़ना (+ बटन)',
    stepNumber: '२ / ५',
    titleHi: 'माता-पिता, भाई-बहन व बच्चे जोड़ें (+ Buttons)',
    instructionHi: 'कार्ड पर क्लिक करने के बाद चारों दिशाओं में (+) बटन आ जाते हैं:',
    detailsHi: [
      '⬆️ ऊपर वाला (+): माता और पिता (Parents) जोड़ने के लिए।',
      '➡️ दाएं व बाएं वाला (+): भाई (Brother), बहन (Sister) या पति/पत्नी (Spouse) जोड़ने के लिए।',
      '⬇️ नीचे वाला (+): बेटा (Son) या बेटी (Daughter) जोड़ने के लिए।',
      '⚓ बायां ऊपर एंकर बटन: किसी सदस्य को मुख्य केंद्र बनाने के लिए।'
    ],
    arrowOverlay: {
      text: '⬆️ माता-पिता के लिए ऊपर (+) दबाएं',
      positionClass: 'top-[36%] left-1/2 -translate-x-1/2',
      direction: 'up'
    }
  },
  {
    image: '/tutorial/step3.png',
    badge: 'चरण ३: रिश्ता चुनना (Select Relation)',
    stepNumber: '३ / ५',
    titleHi: 'रिश्ते का चयन करें (जैसे Father या Mother)',
    instructionHi: 'जब आप ऊपर (+) दबाएंगे, तो पिता या माता चुनने का विकल्प आएगा:',
    detailsHi: [
      'अगर पिता जोड़ रहे हैं तो "Father (पिता)" पर टैप करें।',
      'अगर माता जोड़ रहे हैं तो "Mother (माता)" पर टैप करें।',
      'इसी प्रकार नीचे (+) से Son/Daughter और साइड (+) से Brother/Sister चुन सकते हैं।'
    ],
    arrowOverlay: {
      text: '👉 यहां Father या Mother पर क्लिक करें',
      positionClass: 'top-[50%] left-1/2 -translate-x-1/2 -translate-y-1/2',
      direction: 'tap'
    }
  },
  {
    image: '/tutorial/step4.png',
    badge: 'चरण ४: सदस्य का विवरण भरना (Fill Details)',
    stepNumber: '४ / ५',
    titleHi: 'नाम, गोत्र, फोटो व जन्मतिथि भरें',
    instructionHi: 'व्यक्तिगत जानकारी भरने का फॉर्म खुलेगा:',
    detailsHi: [
      'पूरा नाम और जन्म तिथि दर्ज करें।',
      'गोत्र (Clan) लिस्ट में से चुनें या नया गोत्र टाइप करें।',
      'सदस्य की पासपोर्ट फोटो अपलोड करें (यह कार्ड पर सुंदर गोल फ्रेम में दिखेगी)।',
      'नीचे "Inscribe (जोड़ें)" बटन दबाएं। सदस्य तुरंत वंशावली पेड़ से जुड़ जाएगा!'
    ],
    arrowOverlay: {
      text: '✍️ नाम, गोत्र व फोटो भरकर "जोड़ें" दबाएं',
      positionClass: 'bottom-[12%] left-1/2 -translate-x-1/2',
      direction: 'down'
    }
  },
  {
    image: '/tutorial/step5.png',
    badge: 'चरण ५: फाइल डाउनलोड करके भेजना (Export & Share)',
    stepNumber: '५ / ५',
    titleHi: 'तैयार वंशावली फाइल डाउनलोड करें (Export JSON / ZIP)',
    instructionHi: 'जब परिवार का पेड़ बन जाए, इसे आसानी से सुरक्षित करें या भेजें:',
    detailsHi: [
      'स्क्रीन के नीचे दाएं कोने में सेटिंग्स (गियर आइकन ⚙️) दबाएं।',
      '"Export JSON" पर टैप करें।',
      'फोटो सहित एक संपूर्ण बैकअप फ़ाइल (JSON या ZIP) तुरंत आपके फोन में डाउनलोड हो जाएगी।',
      'इस डाउनलोड फाइल को व्हाट्सएप (WhatsApp) या ईमेल के जरिए हमें भेज दें!'
    ],
    arrowOverlay: {
      text: '📥 "Export JSON" दबाकर फाइल डाउनलोड करें',
      positionClass: 'top-[58%] left-1/2 -translate-x-1/2',
      direction: 'tap'
    }
  }
];

const TutorialModal: React.FC<TutorialModalProps> = ({ isOpen, onClose }) => {
  const { language } = useLanguage();
  const [currentIdx, setCurrentIdx] = useState(0);

  if (!isOpen) return null;

  const current = stepsData[currentIdx];

  const handleNext = () => {
    if (currentIdx < stepsData.length - 1) {
      setCurrentIdx(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentIdx > 0) {
      setCurrentIdx(prev => prev - 1);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-[150] p-2 sm:p-4 overflow-y-auto animate-fade-in">
      <div className="parchment-card w-full max-w-4xl max-h-[94vh] overflow-y-auto flex flex-col relative animate-pop-in border-4 border-[#8b5a2b] shadow-2xl p-4 sm:p-6 text-[#4a2e12]">
        
        {/* Decorative corners */}
        <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-[#8b5a2b] pointer-events-none"></div>
        <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-[#8b5a2b] pointer-events-none"></div>
        <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-[#8b5a2b] pointer-events-none"></div>
        <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-[#8b5a2b] pointer-events-none"></div>

        {/* Header */}
        <div className="flex justify-between items-center mb-3 border-b-2 border-[#8b5a2b]/40 pb-2">
          <div className="flex items-center gap-2">
            <span className="text-2xl">📱</span>
            <div>
              <h2 className="text-base sm:text-xl font-black uppercase tracking-wider text-[#4a2e12]">
                मोबाइल पर वंशावली कैसे बनाएं (Mobile Tutorial)
              </h2>
              <span className="text-[11px] font-bold text-[#8b5a2b] tracking-wider uppercase">
                वास्तविक मोबाइल स्क्रीनशॉट और तीरों के साथ समझें
              </span>
            </div>
          </div>
          
          <button 
            onClick={onClose}
            className="px-3 py-1 bg-[#8b5a2b] hover:bg-[#6c421b] text-[#fdf5e6] text-xs font-bold rounded shadow transition-colors"
          >
            {t('close', language)}
          </button>
        </div>

        {/* Step Progress Pills */}
        <div className="flex items-center justify-between gap-1 mb-3 overflow-x-auto pb-1 no-scrollbar">
          {stepsData.map((s, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentIdx(idx)}
              className={`px-2.5 py-1 text-xs font-bold rounded-sm border whitespace-nowrap transition-all ${
                idx === currentIdx
                  ? 'bg-[#8b5a2b] text-[#fdf5e6] border-[#5c3a18] shadow-sm'
                  : 'bg-[#f4ecd8] text-[#8b5a2b] border-[#8b5a2b]/40 hover:bg-[#e8dcc4]'
              }`}
            >
              {s.badge}
            </button>
          ))}
        </div>

        {/* Main Content: Split Grid (Left: Real Screenshot with Pointer, Right: Detailed Step Guide) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 flex-1 items-start">
          
          {/* Mobile Screenshot Container (Left side) */}
          <div className="md:col-span-6 flex flex-col items-center">
            <div className="relative w-full max-w-[280px] sm:max-w-[320px] aspect-[390/740] rounded-[24px] border-[5px] border-[#3a230f] bg-black shadow-2xl overflow-hidden flex items-center justify-center">
              
              {/* Phone Speaker Notch */}
              <div className="absolute top-2 w-20 h-3 bg-[#3a230f] rounded-full z-20"></div>

              {/* The Real Mobile Screenshot Image */}
              <img 
                src={current.image} 
                alt={current.titleHi} 
                className="w-full h-full object-cover object-top select-none pointer-events-none" 
              />

              {/* Dynamic Animated Pointer / Arrow Annotation */}
              <div className={`absolute z-30 pointer-events-none px-3 py-1.5 rounded-lg shadow-2xl border-2 border-yellow-400 bg-black/85 text-yellow-300 font-black text-xs text-center flex items-center gap-1.5 animate-bounce ${current.arrowOverlay.positionClass}`}>
                <span>{current.arrowOverlay.text}</span>
              </div>

            </div>

            <span className="text-[11px] font-bold text-[#7c4d1e] mt-2 italic text-center">
              * वास्तविक मोबाइल स्क्रीनशॉट (Real Mobile View)
            </span>
          </div>

          {/* Right Side: Step Instruction & Hindi Guide */}
          <div className="md:col-span-6 flex flex-col gap-3 bg-[#f4ecd8] p-4 sm:p-5 rounded-lg border-2 border-[#8b5a2b]/40 shadow-inner">
            
            <div className="flex items-center justify-between border-b border-[#8b5a2b]/30 pb-2">
              <span className="px-2.5 py-0.5 bg-[#8b5a2b] text-[#fdf5e6] text-xs font-black rounded uppercase tracking-wider">
                {current.stepNumber}
              </span>
              <span className="text-xs font-bold text-[#8b5a2b]">
                {current.badge}
              </span>
            </div>

            <h3 className="text-lg sm:text-xl font-black text-[#4a2e12] leading-snug">
              {current.titleHi}
            </h3>

            <p className="text-sm font-bold text-[#8b5a2b] bg-[#e8dcc4] p-2.5 rounded border border-[#8b5a2b]/30">
              {current.instructionHi}
            </p>

            <div className="flex flex-col gap-2 mt-1">
              <span className="text-xs font-black uppercase tracking-wider text-[#7c4d1e]">
                विस्तृत जानकारी (Step-by-step instructions):
              </span>
              <ul className="flex flex-col gap-2 text-xs sm:text-sm font-semibold text-[#4a2e12]">
                {current.detailsHi.map((item, i) => (
                  <li key={i} className="flex items-start gap-2 bg-[#fdf5e6] p-2 rounded border border-[#8b5a2b]/20">
                    <CheckCircle2 size={16} className="text-green-700 flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Quick Navigation Between Steps */}
            <div className="mt-4 flex items-center justify-between border-t border-[#8b5a2b]/30 pt-3">
              <button 
                onClick={handlePrev}
                disabled={currentIdx === 0}
                className="px-3 py-1.5 border-2 border-[#8b5a2b] disabled:opacity-30 rounded text-xs font-bold hover:bg-[#8b5a2b]/10 transition-colors flex items-center gap-1"
              >
                <ChevronLeft size={16} />
                <span>पिछला (Previous)</span>
              </button>

              <button 
                onClick={handleNext}
                disabled={currentIdx === stepsData.length - 1}
                className="px-4 py-1.5 bg-[#8b5a2b] hover:bg-[#6c421b] disabled:opacity-30 text-[#fdf5e6] rounded text-xs font-bold shadow transition-colors flex items-center gap-1"
              >
                <span>अगला चरण (Next)</span>
                <ChevronRight size={16} />
              </button>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};

export default TutorialModal;
