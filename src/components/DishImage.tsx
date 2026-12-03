import { useState } from 'react';
import { Utensils } from 'lucide-react';

interface DishImageProps {
  src?: string;
  alt: string;
  titleFallback: string;
  className?: string;
  lazy?: boolean;
}

export function DishImage({
  src,
  alt,
  titleFallback,
  className = 'w-full h-full object-cover',
  lazy = true,
}: DishImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#EAE3D7] via-[#E5D8C8] to-[#D9CFC0] text-[#57534E] p-4 text-center"
        role="img"
        aria-label={alt || titleFallback}
      >
        <Utensils className="w-6 h-6 mb-2 opacity-65" aria-hidden="true" />
        <span className="text-xs font-medium leading-snug line-clamp-2 max-w-[160px]">
          {titleFallback}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={lazy ? 'lazy' : 'eager'}
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
