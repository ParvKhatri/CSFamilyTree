import React from 'react';
import { useLanguage } from '../LanguageContext';
import { t } from '../i18n';

interface ConfirmModalProps {
  isOpen: boolean;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({ isOpen, message, onConfirm, onCancel }) => {
  const { language } = useLanguage();
  if (!isOpen || !language) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
      <div className="parchment-card w-full max-w-sm flex flex-col relative animate-pop-in p-6 text-center border-4 border-[#8b5a2b] shadow-2xl">
        
        <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-[#8b5a2b]"></div>
        <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-[#8b5a2b]"></div>
        <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-[#8b5a2b]"></div>
        <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-[#8b5a2b]"></div>

        <h3 className="text-xl font-bold text-[#4a2e12] tracking-wider mb-4 leading-relaxed">
          {message}
        </h3>

        <div className="flex justify-center gap-4 mt-4">
          <button 
            onClick={onCancel} 
            className="px-6 py-2 font-bold text-[#8b5a2b] bg-transparent border-2 border-[#8b5a2b] rounded-sm hover:bg-[#f4ecd8] transition-colors"
          >
            {t('cancel', language)}
          </button>
          <button 
            onClick={onConfirm} 
            className="px-6 py-2 font-bold text-[#fdf5e6] bg-[#8b5a2b] rounded-sm shadow-md hover:bg-[#6c421b] transition-colors uppercase tracking-widest"
          >
            {t('confirm', language)}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
