import React, { useState, useEffect } from 'react';

interface MemberAvatarProps {
  src?: string | null;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<MemberAvatarProps['size']>, string> = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-7 h-7 text-[11px]',
  md: 'w-9 h-9 text-xs',
  lg: 'w-10 h-10 text-sm',
  xl: 'w-16 h-16 text-lg',
};

const getInitials = (name: string): string => {
  const cleaned = (name || 'F').trim();
  if (!cleaned) return 'F';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
};

export const MemberAvatar: React.FC<MemberAvatarProps> = ({
  src,
  name,
  size = 'md',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const sizeCls = SIZE_CLASSES[size];
  const hasUsableSrc = Boolean(src && src.trim().length > 0 && !failed);

  if (!hasUsableSrc) {
    return (
      <div
        role="img"
        aria-label={name}
        className={`${sizeCls} rounded-full bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] font-bold flex items-center justify-center shrink-0 border border-[#E5EAF2] dark:border-slate-700 select-none ${className}`}
      >
        {getInitials(name)}
      </div>
    );
  }

  return (
    <img
      src={src!}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeCls} rounded-full object-cover shrink-0 border border-[#E5EAF2] dark:border-slate-700 bg-slate-100 dark:bg-slate-800 ${className}`}
    />
  );
};
