import React from 'react';
import { useLanguage } from '../LanguageContext';

const LanguageSelector: React.FC = () => {
  const { setLanguage } = useLanguage();

  return (
    <div className="fixed inset-0 bg-[#f4ecd8] ancient-bg flex items-center justify-center z-[200] p-4">
      <div className="parchment-card w-full max-w-md flex flex-col relative animate-pop-in p-8 text-center border-4 border-[#8b5a2b] shadow-2xl">
        <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-[#8b5a2b]"></div>
        <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-[#8b5a2b]"></div>
        <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-[#8b5a2b]"></div>
        <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-[#8b5a2b]"></div>

        <h1 className="text-2xl font-bold text-[#4a2e12] tracking-wider mb-2">
          Select your language
        </h1>
        <h2 className="text-xl font-bold text-[#8b5a2b] mb-8 border-b-2 border-[#8b5a2b] border-opacity-30 pb-4">
          अपनी भाषा चुनें
        </h2>

        <div className="flex flex-col gap-4">
          <button 
            onClick={() => setLanguage('en')}
            className="px-6 py-4 font-bold text-[#fdf5e6] bg-[#8b5a2b] rounded-sm shadow-md hover:bg-[#6c421b] transition-colors uppercase tracking-widest text-lg"
          >
            English
          </button>
          <button 
            onClick={() => setLanguage('hi')}
            className="px-6 py-4 font-bold text-[#fdf5e6] bg-[#8b5a2b] rounded-sm shadow-md hover:bg-[#6c421b] transition-colors tracking-widest text-lg"
          >
            हिन्दी
          </button>
        </div>
      </div>
    </div>
  );
};

export default LanguageSelector;
