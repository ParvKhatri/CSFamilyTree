import React, { useEffect, useState } from 'react';

interface SplashScreenProps {
  onFinish: () => void;
}

const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(onFinish, 1000); // Wait for fade out animation
    }, 3000); // 3 seconds visible + 1s fade = 4 seconds total
    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <div 
      className={`fixed top-0 left-0 w-screen h-screen ancient-bg bg-[#f4ecd8] z-[300] flex flex-col items-center justify-center transition-opacity duration-1000 m-0 p-0 overflow-hidden ${isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
    >
      <div className="flex flex-col items-center justify-center w-full max-w-lg px-4 h-full">
        <div className="relative mb-12 mt-auto">
          {/* Animated glowing nodes effect */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 border-2 border-dashed border-[#8b5a2b] rounded-full animate-spin-slow opacity-30"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 border border-[#daa520] rounded-full animate-[spin_4s_linear_infinite_reverse] opacity-20"></div>
          
          {/* The Icon */}
          <div className="relative z-10 animate-pop-in">
            <img 
              src="/sant_namdev_icon.png" 
              alt="Sant Namdev" 
              className="w-48 h-48 object-contain drop-shadow-xl"
            />
          </div>
        </div>

        <h1 className="text-4xl font-bold text-[#4a2e12] tracking-widest uppercase mb-6 text-center animate-fade-in-up drop-shadow-md">
          Chhimpa Samaaj<br/>Family Tree
        </h1>
        
        <h2 className="text-4xl font-bold text-[#8b5a2b] tracking-wider text-center animate-fade-in-up delay-300 drop-shadow-sm border-t-2 border-[#8b5a2b] border-opacity-30 pt-6 w-full mb-auto">
          छिम्पा समाज<br/>वंशावली
        </h2>
      </div>
    </div>
  );
};

export default SplashScreen;
