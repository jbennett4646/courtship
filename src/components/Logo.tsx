import React from 'react';
import Image from 'next/image';


const Logo: React.FC = () => {
  return (
    <div className="relative h-8 w-[84px] sm:h-12 sm:w-40">
      <Image
        src="/logo.png"
        alt="Courtingly Logo"
        fill
        className="object-contain"
        priority
      />
    </div>
  );
};

export default Logo;