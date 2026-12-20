import React from 'react';

export interface DogAvatarProps {
  nome: string;
  foto?: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-20 h-20 text-2xl',
};

function getInitials(nome: string): string {
  const cleaned = nome.trim();
  if (!cleaned) return '?';
  const words = cleaned.split(/\s+/).filter((w) => /[A-Za-zÀ-ÿ0-9]/.test(w));
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

function isSafeImageSrc(src: string | null | undefined): src is string {
  if (!src) return false;
  const trimmed = src.trim();
  return (
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  );
}

export const DogAvatar: React.FC<DogAvatarProps> = ({
  nome,
  foto,
  size = 'md',
  className = '',
}) => {
  const sizeClass = SIZE_CLASSES[size];

  if (isSafeImageSrc(foto)) {
    return (
      <div
        className={`rounded-full overflow-hidden flex-shrink-0 border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 ${sizeClass} ${className}`}
      >
        <img
          src={foto}
          alt={nome}
          loading="lazy"
          className="w-full h-full object-cover rounded-full"
        />
      </div>
    );
  }

  return (
    <div
      aria-label={nome}
      className={`rounded-full flex-shrink-0 flex items-center justify-center bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold select-none ${sizeClass} ${className}`}
    >
      {getInitials(nome)}
    </div>
  );
};
