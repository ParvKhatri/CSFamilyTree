import React, { useState } from 'react';
import ConfirmModal from './ConfirmModal';
import { MapPin, Map, Menu, X, RotateCcw } from 'lucide-react';
import { useLanguage } from '../LanguageContext';
import { t } from '../i18n';

interface FindMenuProps {
  onOpenSeek: () => void;
  onReset: () => void;
  onMe: () => void;
  onToggleMap: () => void;
  isMapActive: boolean;
  activeSearchCount: number;
  onTourAdvance?: () => void;
  isTourSeekStep?: boolean;
}

const FindMenu: React.FC<FindMenuProps> = ({ onOpenSeek, onReset, onMe, onToggleMap, isMapActive, activeSearchCount, onTourAdvance, isTourSeekStep }) => {
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { language } = useLanguage();

  const handleConfirmReset = () => {
    onReset();
    setResetConfirmOpen(false);
  };

  if (!language) return null;

  return (
    <>
      <div className="absolute top-4 right-4 z-[40] flex flex-col gap-3 items-end">
        
        {/* Mobile Top Row: Direct Action Button (Hide Map or Normal View) + Hamburger Button */}
        <div className="md:hidden flex items-center gap-2 z-50">
          {/* If map is open, show Hide Map directly before the menu button */}
          {isMapActive ? (
            <button
              onClick={() => {
                onToggleMap();
                setIsMenuOpen(false);
              }}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-black uppercase tracking-wider text-[#fdf5e6] bg-[#8b5a2b] hover:bg-[#6c421b] border-2 border-green-500 rounded-sm shadow-lg animate-green-attention cursor-pointer active:scale-95 transition-all"
              title={t('hideMap', language)}
            >
              <Map size={14} />
              <span>{t('hideMap', language)}</span>
            </button>
          ) : (
            /* If search active and map not open, show Normal View button with green zoom pulse */
            activeSearchCount > 0 && (
              <button
                onClick={() => {
                  onReset();
                  setIsMenuOpen(false);
                }}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-black uppercase tracking-wider text-[#fdf5e6] bg-[#8b5a2b] hover:bg-[#6c421b] border-2 border-green-500 rounded-sm shadow-lg animate-green-attention cursor-pointer active:scale-95 transition-all"
                title={t('resetAll', language)}
              >
                <RotateCcw size={14} />
                <span>{language === 'hi' ? 'सामान्य दृश्य' : 'Normal View'}</span>
              </button>
            )
          )}

          <button 
            data-tour="seek-btn"
            onClick={() => {
              if (isTourSeekStep) {
                onOpenSeek();
                if (onTourAdvance) onTourAdvance();
              } else {
                setIsMenuOpen(!isMenuOpen);
              }
            }}
            className="relative p-3 text-[#fdf5e6] bg-[#8b5a2b] hover:bg-[#6c421b] rounded-sm shadow-md border border-[#5c3a18] flex items-center justify-center animate-pop-in cursor-pointer"
          >
            {/* Pulsing ring behind the button to draw attention */}
            {!isMenuOpen && isTourSeekStep && (
              <span className="absolute inset-0 rounded-sm border-2 border-[#8b5a2b] animate-ping opacity-75"></span>
            )}
            {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Menu Items (Hidden on mobile unless open, always visible on md+) */}
        <div className={`flex-col gap-3 items-end ${isMenuOpen ? 'flex' : 'hidden'} md:flex`}>
          
          {/* Desktop Hide Map button if Map is active */}
          {isMapActive && (
            <button 
              onClick={() => { 
                onToggleMap(); 
                setIsMenuOpen(false); 
              }}
              className="hidden md:flex items-center justify-center gap-2 px-4 py-3 text-sm uppercase tracking-widest font-bold text-[#fdf5e6] bg-[#8b5a2b] hover:bg-[#6c421b] rounded-sm shadow-md border-2 border-green-500 animate-green-attention w-full max-w-[224px] cursor-pointer hover:scale-105 transition-all"
            >
              <Map size={16} />
              <span>{t('hideMap', language)}</span>
            </button>
          )}

          {!isMapActive && (
            <div className="flex items-center gap-2 w-full max-w-[224px]">
              {activeSearchCount > 0 && (
                <button 
                  onClick={() => { 
                    onReset(); 
                    setIsMenuOpen(false); 
                  }}
                  className="px-3 py-3 text-xs uppercase tracking-wider font-bold text-[#fdf5e6] bg-[#8b5a2b] hover:bg-[#6c421b] rounded-sm shadow-md border-2 border-green-500 animate-green-attention flex items-center gap-1.5 transition-colors cursor-pointer"
                  title={t('resetAll', language)}
                >
                  <RotateCcw size={14} />
                  <span>{language === 'hi' ? 'सामान्य' : 'Reset'}</span>
                </button>
              )}
              <button 
                data-tour="seek-btn"
                onClick={() => { 
                  onOpenSeek(); 
                  setIsMenuOpen(false); 
                  if (onTourAdvance) onTourAdvance();
                }}
                className="px-4 py-3 text-sm uppercase tracking-widest font-bold text-[#fdf5e6] bg-[#8b5a2b] hover:bg-[#6c421b] rounded-sm shadow-md border border-[#5c3a18] flex-1 text-center"
              >
                {t('seekRelatives', language)} {activeSearchCount > 0 ? `(${activeSearchCount})` : ''}
              </button>
            </div>
          )}

          <div className="parchment-card p-2 flex flex-col gap-2 shadow-xl animate-pop-in w-full min-w-[200px] max-w-[224px]">
            <button 
              onClick={() => { onToggleMap(); setIsMenuOpen(false); }}
              className={`px-3 py-2 text-xs uppercase tracking-widest font-bold text-[#8b5a2b] bg-transparent border border-[#8b5a2b] hover:bg-[#e8dcc4] rounded-sm transition-colors flex items-center justify-center gap-2 w-full ${isMapActive ? 'bg-[#d2b48c]' : ''}`}
            >
              {isMapActive ? <Map size={14} /> : <MapPin size={14} />}
              {isMapActive ? t('hideMap', language) : t('showMap', language)}
            </button>
            
            {!isMapActive && (
              <>
                <button 
                  onClick={() => { setResetConfirmOpen(true); setIsMenuOpen(false); }}
                  className="px-3 py-2 text-xs uppercase tracking-widest font-bold text-[#8b5a2b] bg-transparent border border-[#8b5a2b] hover:bg-[#e8dcc4] rounded-sm transition-colors text-center w-full"
                >
                  {t('resetAll', language)}
                </button>
                <button 
                  onClick={() => { onMe(); setIsMenuOpen(false); }}
                  className="px-3 py-2 text-xs uppercase tracking-widest font-bold text-[#fdf5e6] bg-[#8b5a2b] hover:bg-[#6c421b] rounded-sm transition-colors text-center shadow-md border border-[#5c3a18] w-full"
                >
                  {t('findOrigin', language)}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal 
        isOpen={resetConfirmOpen}
        message={t('resetPrompt', language)}
        onConfirm={handleConfirmReset}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </>
  );
};

export default FindMenu;
