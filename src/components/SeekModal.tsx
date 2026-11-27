import React, { useState, useEffect } from 'react';
import { useLanguage } from '../LanguageContext';
import { t, tRel } from '../i18n';

interface SeekModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (relations: string[]) => void;
  initialSelected: string[];
}

const allRelations = [
  'Father', 'Mother', 'Brother', 'Sister', 'CousinBrother', 'CousinSister', 'Cousin', 
  'Mama', 'Mami', 'Nana', 'Nani', 'Chacha', 'Tau', 'Bua', 
  'Fufa', 'Mosa', 'Mausi', 'Beta', 'Beti', 'Pota', 'Poti', 
  'Dada', 'Dadi', 'Pardada'
];

const SeekModal: React.FC<SeekModalProps> = ({ isOpen, onClose, onApply, initialSelected }) => {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const { language } = useLanguage();

  useEffect(() => {
    if (isOpen) {
      setSelected(new Set(initialSelected));
      setSearch('');
    }
  }, [isOpen, initialSelected]);

  if (!isOpen || !language) return null;

  const filteredRelations = allRelations.filter(r => tRel(r, language).toLowerCase().includes(search.toLowerCase()) || r.toLowerCase().includes(search.toLowerCase()));

  const toggleSelect = (rel: string) => {
    const newSel = new Set(selected);
    if (newSel.has(rel)) {
      newSel.delete(rel);
    } else {
      newSel.add(rel);
    }
    setSelected(newSel);
  };

  const handleApply = () => {
    onApply(Array.from(selected));
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[90] p-3 sm:p-4 overflow-y-auto">
      <div data-tour="seek-modal" className="parchment-card w-full max-w-md flex flex-col relative animate-pop-in border-4 border-[#8b5a2b] shadow-2xl max-h-[85vh] h-[75vh]">
        
        <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-[#8b5a2b]"></div>
        <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-[#8b5a2b]"></div>
        <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-[#8b5a2b]"></div>
        <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-[#8b5a2b]"></div>

        <div className="p-5 border-b-2 border-[#8b5a2b] border-opacity-30 flex justify-between items-center bg-[#fdf5e6] z-10 shrink-0">
          <h2 className="text-xl font-bold text-[#4a2e12] tracking-wider uppercase">
            {t('seekRelatives', language)}
          </h2>
          <button data-tour="seek-close" onClick={onClose} className="text-[#8b5a2b] hover:text-[#4a2e12] font-bold text-2xl transition-colors hover:scale-110">&times;</button>
        </div>
        
        <div className="p-5 flex-1 flex flex-col overflow-hidden">
          <input 
            type="text" 
            placeholder={t('searchRelation', language)}
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full mb-4 p-3 text-lg border-b-2 border-[#8b5a2b] bg-[#f4ecd8] outline-none focus:bg-[#e8dcc4] text-[#4a2e12] placeholder-[#a0522d] shadow-inner rounded-sm"
          />
          
          <div className="flex-1 overflow-y-auto pr-2 ancient-scrollbar grid grid-cols-2 gap-2">
            {filteredRelations.map(rel => (
              <label 
                key={rel} 
                className={`flex items-center gap-3 cursor-pointer p-3 font-bold text-[#4a2e12] border-2 rounded-sm transition-colors ${selected.has(rel) ? 'bg-[#e8dcc4] border-[#8b5a2b]' : 'bg-transparent border-transparent hover:border-[#8b5a2b] border-opacity-30'}`}
              >
                <input 
                  type="checkbox" 
                  checked={selected.has(rel)} 
                  onChange={() => toggleSelect(rel)} 
                  className="accent-[#8b5a2b] w-5 h-5 cursor-pointer"
                />
                <span className="text-base tracking-wide">{tRel(rel, language)}</span>
              </label>
            ))}
            {filteredRelations.length === 0 && (
              <div className="text-sm text-gray-500 italic p-4 col-span-2 text-center">{t('noRelations', language)}</div>
            )}
          </div>
        </div>

        <div className="p-5 border-t-2 border-[#8b5a2b] border-opacity-30 bg-[#fdf5e6] shrink-0 flex justify-end gap-3">
          <button 
            onClick={onClose} 
            className="px-6 py-2 font-bold text-[#8b5a2b] bg-transparent border-2 border-[#8b5a2b] rounded-sm hover:bg-[#f4ecd8] transition-colors"
          >
            {t('cancel', language)}
          </button>
          <button 
            onClick={handleApply} 
            className="px-8 py-2 font-bold text-[#fdf5e6] bg-[#8b5a2b] rounded-sm shadow-md hover:bg-[#6c421b] transition-colors uppercase tracking-widest"
          >
            {t('okay', language)}
          </button>
        </div>

      </div>
    </div>
  );
};

export default SeekModal;
