import React, { useState } from 'react';
import type { PersonData } from '../types';
import { useLanguage } from '../LanguageContext';
import { t } from '../i18n';
import { X, ZoomIn, MapPin, Calendar, User, BookOpen, Compass, ChevronLeft, ChevronRight } from 'lucide-react';

interface ViewMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  person: PersonData | null;
  onEdit?: () => void;
}

const ViewMemberModal: React.FC<ViewMemberModalProps> = ({ isOpen, onClose, person, onEdit }) => {
  const { language } = useLanguage();
  const [fullscreenImage, setFullscreenImage] = useState<string | null>(null);
  const [activeImageIdx, setActiveImageIdx] = useState<number>(0);

  if (!isOpen || !person) return null;

  const allImages: string[] = [];
  if (person.mainImage) allImages.push(person.mainImage);
  if (person.additionalImages && person.additionalImages.length > 0) {
    person.additionalImages.forEach(img => {
      if (img && !allImages.includes(img)) allImages.push(img);
    });
  }

  const openFullscreen = (imgUrl: string) => {
    const idx = allImages.indexOf(imgUrl);
    if (idx !== -1) setActiveImageIdx(idx);
    setFullscreenImage(imgUrl);
  };

  const nextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (allImages.length === 0) return;
    const nextIdx = (activeImageIdx + 1) % allImages.length;
    setActiveImageIdx(nextIdx);
    setFullscreenImage(allImages[nextIdx]);
  };

  const prevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (allImages.length === 0) return;
    const prevIdx = (activeImageIdx - 1 + allImages.length) % allImages.length;
    setActiveImageIdx(prevIdx);
    setFullscreenImage(allImages[prevIdx]);
  };

  const isFemale = person.gender === 'Female';

  return (
    <>
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-3 sm:p-4 overflow-y-auto">
        <div data-tour="profile-modal" className={`parchment-card ${isFemale ? 'parchment-card-female border-[#9c5163]' : 'border-[#8b5a2b]'} w-full max-w-lg flex flex-col relative animate-pop-in border-4 shadow-2xl p-6 sm:p-7 max-h-[90vh] overflow-y-auto`}>
          
          {/* Decorative corners */}
          <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-[#8b5a2b] pointer-events-none"></div>
          <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-[#8b5a2b] pointer-events-none"></div>
          <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-[#8b5a2b] pointer-events-none"></div>
          <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-[#8b5a2b] pointer-events-none"></div>

          {/* Header */}
          <div className="flex justify-between items-center mb-5 border-b border-[#8b5a2b] pb-2">
            <h2 className="text-xl sm:text-2xl font-bold text-[#4a2e12] tracking-wider uppercase flex items-center gap-2">
              <span>{t('personDetails', language)}</span>
            </h2>
            <button 
              data-tour="profile-close"
              onClick={onClose}
              className="px-3 py-1 bg-[#8b5a2b] hover:bg-[#6c421b] text-[#fdf5e6] text-xs font-bold rounded shadow transition-colors"
            >
              {t('close', language)}
            </button>
          </div>

          {/* Profile Content */}
          <div className="flex flex-col gap-5 text-[#4a2e12]">
            
            {/* Top Square Portrait Banner */}
            <div className="flex flex-col items-center">
              <div 
                className="relative group cursor-pointer w-48 h-48 sm:w-56 sm:h-56 rounded-md border-2 border-[#8b5a2b] p-1 bg-[#fdf5e6] shadow-lg overflow-hidden flex items-center justify-center"
                onClick={() => person.mainImage && openFullscreen(person.mainImage)}
              >
                {person.mainImage ? (
                  <img 
                    src={person.mainImage} 
                    alt={person.name} 
                    className="w-full h-full object-cover rounded group-hover:scale-105 transition-transform duration-300" 
                  />
                ) : (
                  <div className="w-full h-full rounded bg-[#e8dcc4] flex flex-col items-center justify-center text-[#8b5a2b]">
                    <span className="font-bold text-6xl">
                      {person.name ? person.name.charAt(0).toUpperCase() : '?'}
                    </span>
                    <span className="text-xs mt-2 opacity-75">{t('noImage', language)}</span>
                  </div>
                )}

                {person.mainImage && (
                  <div className="absolute inset-0 bg-black/40 rounded opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-xs font-bold pointer-events-none">
                    <ZoomIn size={28} className="mb-1 animate-bounce" />
                    <span className="text-xs tracking-wide bg-black/60 px-2.5 py-1 rounded">{t('clickToEnlarge', language)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Identity Summary Card */}
            <div className="flex flex-col items-center text-center bg-[#f4ecd8] p-4 rounded-lg border border-[#8b5a2b]/30 shadow-inner">
              <h3 className="text-2xl sm:text-3xl font-black text-[#4a2e12] tracking-wide break-words">
                {person.name || t('unknown', language)}
              </h3>
              
              {person.gotra && (
                <div className="inline-block px-3 py-1 mt-1.5 bg-[#8b5a2b] text-[#fdf5e6] text-xs font-bold rounded tracking-widest uppercase shadow-sm">
                  {person.gotra}
                </div>
              )}

              <div className="flex flex-wrap justify-center gap-2 mt-3 text-xs font-medium text-[#7c4d1e]">
                {person.gender && (
                  <span className="flex items-center gap-1 bg-[#e8dcc4] px-2.5 py-1 rounded border border-[#8b5a2b]/20">
                    <User size={13} /> {person.gender === 'Male' ? t('male', language) : person.gender === 'Female' ? t('female', language) : t('other', language)}
                  </span>
                )}
                {person.age && (
                  <span className="flex items-center gap-1 bg-[#e8dcc4] px-2.5 py-1 rounded border border-[#8b5a2b]/20">
                    <span>{person.age} {t('yrs', language)}</span>
                  </span>
                )}
                {person.birthdate && (
                  <span className="flex items-center gap-1 bg-[#e8dcc4] px-2.5 py-1 rounded border border-[#8b5a2b]/20">
                    <Calendar size={13} /> {person.birthdate}
                  </span>
                )}
                {person.deathdate && (
                  <span className="flex items-center gap-1 bg-[#e8dcc4] px-2.5 py-1 rounded border border-[#8b5a2b]/20 font-bold" title={language ? t('deathdate', language) : 'Death Date'}>
                    <span>† {person.deathdate}</span>
                  </span>
                )}
              </div>
            </div>

            {/* Additional Portraits Gallery if present */}
            {allImages.length > 1 && (
              <div className="flex flex-col gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#8b5a2b] flex items-center gap-1">
                  <span>📷 {t('additionalPortraits', language)} ({allImages.length})</span>
                </span>
                <div className="flex items-center gap-2 overflow-x-auto p-1.5 bg-[#f4ecd8] rounded border border-[#8b5a2b]/20 no-scrollbar">
                  {allImages.map((img, idx) => (
                    <div 
                      key={idx}
                      onClick={() => openFullscreen(img)}
                      className="relative w-16 h-16 sm:w-18 sm:h-18 flex-shrink-0 rounded border-2 border-[#8b5a2b] overflow-hidden cursor-pointer hover:border-[#daa520] hover:scale-105 transition-all shadow group"
                    >
                      <img src={img} alt={`Portrait ${idx + 1}`} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                        <ZoomIn size={16} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Address & Geographic Coordinates */}
            {(person.address || person.latitude || person.longitude) && (
              <div className="bg-[#fdf8ee] p-3.5 rounded border border-[#8b5a2b]/30 shadow-sm flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#8b5a2b] uppercase tracking-wider">
                  <MapPin size={15} />
                  <span>{t('address', language)}</span>
                </div>
                {person.address ? (
                  <p className="text-sm font-semibold text-[#4a2e12] pl-5">{person.address}</p>
                ) : (
                  <p className="text-xs italic text-[#7c4d1e] pl-5">{t('unknownOrigin', language)}</p>
                )}
                {(person.latitude || person.longitude) && (
                  <div className="flex items-center gap-1 text-[11px] text-[#a0522d] font-mono pl-5">
                    <Compass size={13} />
                    <span>Lat: {person.latitude || 'N/A'}, Lon: {person.longitude || 'N/A'}</span>
                  </div>
                )}
              </div>
            )}

            {/* Chronicle / Biography Description */}
            {person.bodyDescription ? (
              <div className="bg-[#fdf8ee] p-3.5 rounded border border-[#8b5a2b]/30 shadow-sm flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#8b5a2b] uppercase tracking-wider">
                  <BookOpen size={15} />
                  <span>{t('description', language)}</span>
                </div>
                <p className="text-sm text-[#4a2e12] leading-relaxed whitespace-pre-wrap pl-5 border-l-2 border-[#8b5a2b]/30">
                  {person.bodyDescription}
                </p>
              </div>
            ) : null}

            {/* Action Bar */}
            <div className="flex justify-end gap-3 mt-2 border-t border-[#8b5a2b]/40 pt-4">
              {onEdit && (
                <button 
                  onClick={() => {
                    onClose();
                    onEdit();
                  }}
                  className="px-5 py-2 bg-[#fdf5e6] text-[#8b5a2b] border-2 border-[#8b5a2b] hover:bg-[#f4ecd8] font-bold rounded shadow transition-colors text-sm"
                >
                  {t('editPerson', language)}
                </button>
              )}
              <button 
                onClick={onClose}
                className="px-6 py-2 bg-[#8b5a2b] hover:bg-[#6c421b] text-[#fdf5e6] font-bold rounded shadow transition-colors text-sm"
              >
                {t('close', language)}
              </button>
            </div>

          </div>
        </div>
      </div>

      {/* Full Screen Image Preview Modal */}
      {fullscreenImage && (
        <div 
          className="fixed inset-0 bg-black/95 z-[200] flex flex-col items-center justify-center p-2 sm:p-6 backdrop-blur-md animate-fade-in"
          onClick={() => setFullscreenImage(null)}
        >
          {/* Top Bar with Close button & Counter */}
          <div className="absolute top-4 left-4 right-4 flex justify-between items-center z-[210] pointer-events-none">
            <div className="text-[#f4ecd8] bg-black/60 px-3 py-1 rounded text-sm font-bold tracking-widest pointer-events-auto">
              {person.name} {allImages.length > 1 ? `(${activeImageIdx + 1} / ${allImages.length})` : ''}
            </div>
            <button 
              onClick={(e) => {
                e.stopPropagation();
                setFullscreenImage(null);
              }}
              className="bg-white/20 hover:bg-white/40 text-white rounded-full p-2.5 transition-colors shadow-2xl pointer-events-auto"
              title="Close Preview (Esc)"
            >
              <X size={24} />
            </button>
          </div>

          {/* Left Arrow if multiple */}
          {allImages.length > 1 && (
            <button 
              onClick={prevImage}
              className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/80 text-white p-3 rounded-full border border-white/20 transition-all z-[210] hover:scale-110"
              title="Previous Image"
            >
              <ChevronLeft size={28} />
            </button>
          )}

          {/* Main Enlarge Image Display */}
          <div 
            className="max-w-[95vw] max-h-[85vh] flex items-center justify-center p-2"
            onClick={(e) => e.stopPropagation()}
          >
            <img 
              src={fullscreenImage} 
              alt={person.name} 
              className="max-w-full max-h-[85vh] object-contain rounded border-2 border-[#8b5a2b] shadow-2xl animate-pop-in" 
            />
          </div>

          {/* Right Arrow if multiple */}
          {allImages.length > 1 && (
            <button 
              onClick={nextImage}
              className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/80 text-white p-3 rounded-full border border-white/20 transition-all z-[210] hover:scale-110"
              title="Next Image"
            >
              <ChevronRight size={28} />
            </button>
          )}

          <div className="absolute bottom-4 text-xs text-[#f4ecd8]/70 tracking-widest uppercase pointer-events-none">
            {t('clickToEnlarge', language)} / Esc to exit
          </div>
        </div>
      )}
    </>
  );
};

export default ViewMemberModal;
