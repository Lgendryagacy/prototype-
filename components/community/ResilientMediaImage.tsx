import React, { useState, useEffect } from 'react';
import { Image as ImageIcon } from 'lucide-react';

interface ResilientMediaImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export const ResilientMediaImage: React.FC<ResilientMediaImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  loading = 'lazy',
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-[#F1F5F9] dark:bg-slate-900 text-slate-400 dark:text-slate-500 p-4 text-center">
        <ImageIcon className="w-6 h-6 text-[#489FFF]/70" />
        <span className="text-[11px] font-medium line-clamp-1 max-w-full px-2">
          {alt || 'Image preview unavailable offline'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={loading}
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
