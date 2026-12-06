import { useEffect, useState } from 'react';

interface ArtworkOrVinylThumbProps {
  src?: string;
  alt: string;
  className?: string;
}

export function ArtworkOrVinylThumb({
  src,
  alt,
  className = 'w-10 h-10 rounded-md',
}: ArtworkOrVinylThumbProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const validSrc = Boolean(src && src.trim().length > 0 && !failed);

  if (validSrc) {
    return (
      <div
        className={`relative overflow-hidden bg-[var(--th-surface-elevated)] border border-[var(--th-border)] shrink-0 ${className}`}
      >
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      aria-label={alt}
      className={`relative overflow-hidden bg-[var(--th-surface-elevated)] border border-[var(--th-border)] flex items-center justify-center shrink-0 ${className}`}
    >
      <div
        className="w-[78%] h-[78%] rounded-full relative flex items-center justify-center"
        style={{
          backgroundColor: '#0A0B0E',
          backgroundImage:
            'repeating-radial-gradient(circle at center, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, rgba(10,11,14,0.95) 1.5px, rgba(18,20,26,0.95) 2.5px)',
          boxShadow: 'inset 0 0 0 1px var(--th-border-strong)',
        }}
      >
        <div
          className="w-[34%] h-[34%] rounded-full flex items-center justify-center"
          style={{ backgroundColor: 'var(--th-accent)' }}
        >
          <div className="w-[34%] h-[34%] rounded-full bg-[#060709]" />
        </div>
      </div>
    </div>
  );
}
