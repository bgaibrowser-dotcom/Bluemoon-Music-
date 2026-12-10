import React, { useState } from 'react';
import { Disc3 } from 'lucide-react';

interface ArtworkCoverProps {
  src?: string;
  alt: string;
  seed?: string;
  className?: string;
}

const PALETTES = [
  'from-[#111936] via-[#2E1A5E] to-[#0A0F24]',
  'from-[#1B1238] via-[#4C1D95] to-[#0E172A]',
  'from-[#0F172A] via-[#3730A3] to-[#1E1B4B]',
  'from-[#161433] via-[#5B21B6] to-[#090D1A]',
];

export const ArtworkCover: React.FC<ArtworkCoverProps> = ({
  src,
  alt,
  seed = 'BM',
  className = 'w-full h-full',
}) => {
  const [failed, setFailed] = useState(false);

  const hash = seed.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const gradient = PALETTES[hash % PALETTES.length];

  if (!src || failed) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br ${gradient} flex items-center justify-center text-violet-200/80 select-none ${className}`}
        aria-label={alt}
      >
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_30%_25%,rgba(196,181,253,0.45),transparent_55%)]" />
        <Disc3 className="w-1/3 h-1/3 stroke-[1.5]" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
};
