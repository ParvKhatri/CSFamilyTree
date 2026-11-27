import React from 'react';
import { useLanguage } from '../LanguageContext';
import { t } from '../i18n';
import { Download } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExportJSON: () => void;
  onExportCSV: () => void;
  onExportXML: () => void;
  onImportJSON: (file: File) => void;
  onOpenTutorial?: () => void;
  deferredPrompt?: any;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ 
  isOpen, onClose, onExportJSON, onExportCSV, onExportXML, onImportJSON, onOpenTutorial, deferredPrompt
}) => {
  const { language, setLanguage } = useLanguage();

  const [fontSize, setFontSize] = React.useState<number>(() => {
    const saved = localStorage.getItem('appFontSize');
    return saved ? parseInt(saved, 10) : 16;
  });

  React.useEffect(() => {
    document.documentElement.style.fontSize = `${fontSize}px`;
    localStorage.setItem('appFontSize', fontSize.toString());
  }, [fontSize]);

  const changeFontSize = (delta: number) => {
    setFontSize(prev => Math.min(Math.max(prev + delta, 12), 30));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-3 sm:p-4 overflow-y-auto">
      <div className="parchment-card w-full max-w-sm max-h-[90vh] overflow-y-auto flex flex-col relative animate-pop-in border-4 border-[#8b5a2b] shadow-2xl p-6">
        
        {/* Decorative corners */}
        <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-[#8b5a2b]"></div>
        <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-[#8b5a2b]"></div>
        <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-[#8b5a2b]"></div>
        <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-[#8b5a2b]"></div>

        <div className="flex justify-between items-center mb-6 border-b border-[#8b5a2b] pb-2">
          <h2 className="text-xl font-bold text-[#4a2e12] tracking-wider uppercase">
            {language ? t('settings', language) : 'Settings'}
          </h2>
          <button data-tour="settings-close" onClick={onClose} className="text-[#8b5a2b] hover:text-[#4a2e12] font-bold text-2xl transition-colors hover:scale-110 cursor-pointer" title="Close">&times;</button>
        </div>

        <div className="flex flex-col gap-6 text-center text-[#4a2e12]">
          
          {/* Language Selection */}
          <div className="flex flex-col gap-3">
            <h3 className="font-bold text-sm tracking-widest text-[#daa520] uppercase">{language ? t('selectLanguage', language) : 'Select Language'}</h3>
            <div className="flex justify-center gap-4">
              <button 
                onClick={() => setLanguage('en')}
                className={`px-4 py-2 font-bold rounded-sm border-2 transition-colors tracking-widest ${language === 'en' ? 'bg-[#8b5a2b] text-[#fdf5e6] border-[#8b5a2b]' : 'bg-transparent text-[#8b5a2b] border-[#8b5a2b] hover:bg-[#f4ecd8]'}`}
              >
                English
              </button>
              <button 
                onClick={() => setLanguage('hi')}
                className={`px-4 py-2 font-bold rounded-sm border-2 transition-colors tracking-widest ${language === 'hi' ? 'bg-[#8b5a2b] text-[#fdf5e6] border-[#8b5a2b]' : 'bg-transparent text-[#8b5a2b] border-[#8b5a2b] hover:bg-[#f4ecd8]'}`}
              >
                हिन्दी
              </button>
            </div>
          </div>

          {/* Font Size Adjuster */}
          <div className="flex flex-col gap-3">
            <h3 className="font-bold text-sm tracking-widest text-[#daa520] uppercase">{language === 'hi' ? 'फ़ॉन्ट आकार बदलें' : 'Change Font Size'}</h3>
            <div className="flex justify-center items-center gap-4">
              <button 
                onClick={() => changeFontSize(-2)}
                className="w-10 h-10 flex items-center justify-center font-bold text-2xl rounded-sm border-2 bg-transparent text-[#8b5a2b] border-[#8b5a2b] hover:bg-[#f4ecd8] transition-colors shadow-sm"
                title={language === 'hi' ? 'छोटा करें' : 'Decrease Size'}
              >
                -
              </button>
              <span className="font-bold text-lg w-8 text-center">{fontSize}</span>
              <button 
                onClick={() => changeFontSize(2)}
                className="w-10 h-10 flex items-center justify-center font-bold text-2xl rounded-sm border-2 bg-transparent text-[#8b5a2b] border-[#8b5a2b] hover:bg-[#f4ecd8] transition-colors shadow-sm"
                title={language === 'hi' ? 'बड़ा करें' : 'Increase Size'}
              >
                +
              </button>
            </div>
          </div>

          <div className="w-full h-[1px] bg-gradient-to-r from-transparent via-[#8b5a2b] to-transparent opacity-40 my-2"></div>

          {/* Data Management */}
          <div className="flex flex-col gap-3">
            <h3 className="font-bold text-sm tracking-widest text-[#daa520] uppercase">{language === 'hi' ? 'डेटा प्रबंधन' : 'Data Management'}</h3>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <button onClick={onExportJSON} className="px-2 py-2 font-bold rounded-sm border-2 bg-transparent text-[#8b5a2b] border-[#8b5a2b] hover:bg-[#f4ecd8] transition-colors">Export JSON</button>
              <button onClick={onExportCSV} className="px-2 py-2 font-bold rounded-sm border-2 bg-transparent text-[#8b5a2b] border-[#8b5a2b] hover:bg-[#f4ecd8] transition-colors">Export CSV</button>
              <button onClick={onExportXML} className="px-2 py-2 font-bold rounded-sm border-2 bg-transparent text-[#8b5a2b] border-[#8b5a2b] hover:bg-[#f4ecd8] transition-colors">Export XML</button>
              <label className="px-2 py-2 font-bold rounded-sm border-2 bg-transparent text-[#8b5a2b] border-[#8b5a2b] hover:bg-[#f4ecd8] transition-colors cursor-pointer text-center">
                Import JSON / ZIP
                <input type="file" accept=".json,.zip" className="hidden" onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    onImportJSON(e.target.files[0]);
                  }
                }} />
              </label>
            </div>
          </div>

          {/* How to Use / Tutorial Button */}
          {onOpenTutorial && (
            <button 
              onClick={() => {
                onClose();
                onOpenTutorial();
              }}
              className="w-full py-2.5 font-bold rounded-sm border-2 bg-[#8b5a2b] text-[#fdf5e6] border-[#5c3a18] hover:bg-[#6c421b] transition-all flex items-center justify-center gap-2 shadow-md text-xs uppercase tracking-wider animate-pop-in"
            >
              <span>🎬</span>
              <span>{t('howToUse', language)}</span>
            </button>
          )}

          {/* Install App Button */}
          <div className="flex flex-col gap-1.5 p-2.5 bg-[#f4ecd8] border-2 border-[#8b5a2b]/40 rounded-sm">
            <button
              onClick={() => {
                if (deferredPrompt) {
                  deferredPrompt.prompt();
                  deferredPrompt.userChoice.then(() => {});
                } else {
                  alert(language === 'hi' 
                    ? "फ़ोन में ऐप इंस्टॉल करने के लिए:\nब्राउज़र के ऊपर दाईं ओर तीन बिंदुओं (⋮) या शेयर आइकन पर टैप करें और 'Add to Home screen' (होम स्क्रीन पर जोड़ें) या 'Install App' चुनें।" 
                    : "To install app on your phone:\nTap browser menu (⋮ or Share) and select 'Add to Home screen' or 'Install App'.");
                }
              }}
              className="w-full py-2.5 font-black text-xs uppercase tracking-wider rounded-sm border-2 border-green-700 bg-green-700 hover:bg-green-800 text-white transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer animate-pop-in"
            >
              <Download size={16} />
              <span>{language === 'hi' ? '📲 ऐप इंस्टॉल करें (Install App)' : '📲 Install App (PWA)'}</span>
            </button>
            <p className="text-[11px] text-[#4a2e12]/75 font-semibold leading-tight">
              {language === 'hi' ? 'मोबाइल पर बिना इंटरनेट ऑफ़लाइन चलाने के लिए ऐप इंस्टॉल करें।' : 'Install for offline usage without internet.'}
            </p>
          </div>

          <div className="w-full h-[1px] bg-gradient-to-r from-transparent via-[#8b5a2b] to-transparent opacity-40 my-2"></div>

          {/* Credits */}
          <div className="flex flex-col items-center gap-1">
            <p className="text-sm font-bold opacity-80">Version 1.0.0</p>
            <p className="text-sm font-black mt-2">Created/Developed by:</p>
            <p className="text-lg font-bold text-[#b8860b]">Parv Khatri(Chablamori)</p>
            <a 
              href="mailto:parvkhatriofficial@gmail.com" 
              className="text-xs text-[#8b5a2b] hover:text-[#4a2e12] underline tracking-wider lowercase opacity-90 transition-colors"
            >
              parvkhatriofficial@gmail.com
            </a>
            <p className="text-xs font-bold tracking-widest uppercase mt-2 opacity-80 italic">Devoted to Chhimpa Samaaj</p>
          </div>

          {/* Close Action */}
          <div className="mt-2 flex justify-center">
            <button 
              onClick={onClose} 
              className="px-6 py-2 bg-[#8b5a2b] text-[#fdf5e6] font-bold rounded-sm hover:bg-[#6c421b] transition-colors shadow-md"
            >
              {language ? t('close', language) : 'Close'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
