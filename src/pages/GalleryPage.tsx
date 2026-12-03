import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useSeo } from '../lib/seo';
import { DishImage } from '../components/DishImage';

const GALLERY_CATEGORIES = ['All', 'Dishes', 'Kitchen', 'Interior', 'Events'] as const;

export function GalleryPage() {
  const { siteData, navigate } = useSite();
  const { profile, gallery } = siteData;

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useSeo({
    title: `Gallery — ${profile.restaurantName}`,
    description: `Explore photographs of signature dishes, kitchen preparation, and dining interiors at ${profile.restaurantName}.`,
    path: '/gallery',
    siteData,
  });

  const filteredPhotos = useMemo(() => {
    if (selectedCategory === 'All') return gallery;
    return gallery.filter((g) => g.category === selectedCategory);
  }, [gallery, selectedCategory]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % filteredPhotos.length
        );
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + filteredPhotos.length) % filteredPhotos.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, filteredPhotos.length]);

  const activePhoto = lightboxIndex !== null ? filteredPhotos[lightboxIndex] : null;

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 pt-8 sm:pt-12 space-y-10">
      <div className="glass-surface rounded-[32px] p-8 sm:p-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-[#57534E]">Atmosphere &amp; Plates</p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#161614]">
            Photo Gallery
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
            Culinary studies, dining room architecture, and behind-the-pass preparation. Select any
            photograph to inspect full screen.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {GALLERY_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setLightboxIndex(null);
                }}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#161614] text-[#FAF8F5]'
                    : 'bg-white/80 text-[#57534E] border border-[#161614]/10 hover:text-[#161614]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {filteredPhotos.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center space-y-2">
          <p className="font-display text-lg font-bold text-[#161614]">
            No photographs in this category yet
          </p>
          <p className="text-sm text-[#57534E]">
            Add genuine restaurant photography for this section in the Owner Portal.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPhotos.map((photo, index) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setLightboxIndex(index)}
              className="group glass-card rounded-3xl overflow-hidden text-left transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161614]"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#EAE3D7]">
                <DishImage
                  src={photo.imageUrl}
                  alt={photo.altText}
                  titleFallback={photo.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-5 space-y-1">
                <p className="text-xs text-[#57534E]">{photo.category}</p>
                <h2 className="font-display text-base font-bold text-[#161614]">{photo.title}</h2>
                <p className="text-xs text-[#57534E] line-clamp-2">{photo.caption}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      <div className="glass-surface rounded-[32px] p-8 text-center space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#161614]">
          Experience the Dining Room in Person
        </h2>
        <button
          type="button"
          onClick={() => navigate('/reservations')}
          className="px-6 py-3 rounded-full bg-[#161614] text-[#FAF8F5] text-sm font-semibold hover:bg-[#2E2D29] transition-colors"
        >
          Book a Table
        </button>
      </div>

      {/* Lightbox Modal */}
      {activePhoto && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-[#161614]/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label="Close lightbox"
            className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25 transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>

          {filteredPhotos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex(
                    (lightboxIndex - 1 + filteredPhotos.length) % filteredPhotos.length
                  )
                }
                aria-label="Previous image"
                className="absolute left-3 sm:left-6 w-11 h-11 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25 transition-colors"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setLightboxIndex((lightboxIndex + 1) % filteredPhotos.length)}
                aria-label="Next image"
                className="absolute right-3 sm:right-6 w-11 h-11 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25 transition-colors"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </>
          )}

          <div className="max-w-4xl w-full space-y-4">
            <div className="aspect-[16/10] w-full rounded-3xl overflow-hidden bg-black/30">
              <DishImage
                src={activePhoto.imageUrl}
                alt={activePhoto.altText}
                titleFallback={activePhoto.title}
                lazy={false}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-white/90 px-2">
              <div>
                <h3 className="font-display text-lg font-bold">{activePhoto.title}</h3>
                <p className="text-sm text-white/75">{activePhoto.caption}</p>
              </div>
              <span className="text-xs tabular-nums text-white/70 shrink-0">
                {lightboxIndex + 1} / {filteredPhotos.length}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
