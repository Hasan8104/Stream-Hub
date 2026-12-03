import React, { useState } from 'react';

interface ChannelAvatarProps {
  src?: string;
  name: string;
  sizeClass?: string;
  className?: string;
}

export const ChannelAvatar: React.FC<ChannelAvatarProps> = ({
  src,
  name,
  sizeClass = 'w-9 h-9',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const initial = (name || 'U').trim().charAt(0).toUpperCase();

  if (src && !imgFailed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-full object-cover shrink-0 bg-neutral-200 dark:bg-[#272727] ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={`${sizeClass} rounded-full shrink-0 bg-neutral-800 dark:bg-[#3A3A3A] text-white font-semibold flex items-center justify-center text-xs select-none ${className}`}
    >
      {initial}
    </div>
  );
};
