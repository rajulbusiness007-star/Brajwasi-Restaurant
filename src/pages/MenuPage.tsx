import { useEffect, useMemo, useState } from 'react';
import { Download, Plus, Search, ShoppingBag, SlidersHorizontal } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { formatPrice } from '../lib/formatters';
import { useSeo } from '../lib/seo';
import { DietaryLabel } from '../types/restaurant';
import { DishImage } from '../components/DishImage';

const DIETARY_OPTIONS: DietaryLabel[] = [
  'Vegetarian',
  'Vegan',
  'Gluten-Free',
  'Dairy-Free',
  'Spicy',
];

export function MenuPage() {
  const { siteData, navigate, addToCart, cartCount, setCartOpen } = useSite();
  const { profile, categories, menuItems, orderingSettings } = siteData;

  const initialCategory = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    const cat = params.get('category');
    return cat && categories.includes(cat) ? cat : 'All';
  }, [categories]);

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDietary, setSelectedDietary] = useState<DietaryLabel[]>([]);
  const [selectedOptionsByDish, setSelectedOptionsByDish] = useState<Record<string, string>>({});

  useEffect(() => {
    setSelectedCategory(initialCategory);
  }, [initialCategory]);

  useSeo({
    title: `Menu — ${profile.restaurantName}`,
    description: `Browse ${profile.restaurantName}'s digital menu with categories, dietary labels, allergen notes, and seasonal dishes.`,
    path: '/menu',
    siteData,
  });

  const toggleDietary = (label: DietaryLabel) => {
    setSelectedDietary((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (selectedDietary.length > 0) {
        const hasAll = selectedDietary.every((tag) => item.dietaryLabels.includes(tag));
        if (!hasAll) return false;
      }
      if (q) {
        const hay = `${item.name} ${item.description} ${item.category} ${item.allergens}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [menuItems, selectedCategory, selectedDietary, searchQuery]);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 pt-8 sm:pt-12 space-y-10">
      {/* Header */}
      <div className="glass-surface rounded-[32px] p-8 sm:p-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <p className="text-xs font-medium text-[#57534E]">
            {profile.cuisine} · {profile.currencyCode}
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#161614] text-balance">
            Our Digital Menu
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
            Explore starters, main courses, desserts, and drinks. Dietary tags and allergen details
            are maintained directly by the kitchen team.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {profile.menuPdfUrl && (
            <a
              href={profile.menuPdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/85 border border-[#161614]/15 text-xs font-semibold text-[#161614] hover:bg-white transition-colors"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Download Menu PDF
            </a>
          )}
          {orderingSettings.mode === 'request' && (
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#161614] text-[#FAF8F5] text-xs font-semibold hover:bg-[#2E2D29] transition-colors"
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              Order Bag ({cartCount})
            </button>
          )}
        </div>
      </div>

      {/* Search, Category Tabs & Dietary Filters */}
      <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
          {/* Search Input */}
          <label className="relative flex-1 max-w-md">
            <span className="sr-only">Search menu dishes</span>
            <Search
              className="w-4 h-4 text-[#57534E] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dishes, ingredients, or allergens..."
              className="w-full h-11 pl-11 pr-4 rounded-2xl bg-white/90 border border-[#161614]/15 text-sm text-[#161614] placeholder:text-[#57534E]/70 focus:outline-none focus:ring-2 focus:ring-[#161614]"
            />
          </label>

          {/* Category Filter Tabs */}
          <div
            role="tablist"
            aria-label="Menu categories"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0"
          >
            {['All', ...categories].map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#161614] text-[#FAF8F5]'
                      : 'bg-white/75 text-[#57534E] hover:text-[#161614] border border-[#161614]/10'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Dietary Filter Buttons */}
        <div className="pt-4 border-t border-[#161614]/[0.07] flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] mr-2">
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            Dietary Filters:
          </span>
          {DIETARY_OPTIONS.map((tag) => {
            const active = selectedDietary.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={active}
                onClick={() => toggleDietary(tag)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#161614] text-[#FAF8F5]'
                    : 'bg-white/70 text-[#57534E] border border-[#161614]/10 hover:text-[#161614]'
                }`}
              >
                {tag}
              </button>
            );
          })}
          {(selectedCategory !== 'All' || selectedDietary.length > 0 || searchQuery) && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSelectedDietary([]);
                setSearchQuery('');
              }}
              className="ml-auto text-xs font-semibold text-[#161614] underline underline-offset-4"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Menu Grid */}
      {filteredItems.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center space-y-3">
          <p className="font-display text-xl font-bold text-[#161614]">
            No dishes match your current filters
          </p>
          <p className="text-sm text-[#57534E]">
            Try clearing a dietary filter or searching for another ingredient.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => {
            const activeOption =
              selectedOptionsByDish[item.id] || item.customizationOptions[0] || undefined;

            return (
              <article
                key={item.id}
                className="glass-card rounded-3xl overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div>
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#EAE3D7]">
                    <DishImage
                      src={item.imageUrl}
                      alt={item.name}
                      titleFallback={item.name}
                    />
                  </div>

                  <div className="p-6 space-y-3">
                    {/* Unboxed inline metadata */}
                    <p className="text-xs text-[#57534E]">
                      <span>{item.category}</span>
                      {item.isChefRecommended && (
                        <>
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span className="font-semibold text-[#161614]">Chef&apos;s Selection</span>
                        </>
                      )}
                      {item.isSeasonal && (
                        <>
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span>Seasonal</span>
                        </>
                      )}
                      {!item.isAvailable && (
                        <>
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span className="font-semibold text-red-800">Currently Unavailable</span>
                        </>
                      )}
                    </p>

                    <div className="flex items-start justify-between gap-3">
                      <h2 className="font-display text-lg font-bold text-[#161614] leading-snug">
                        {item.name}
                      </h2>
                      <span className="text-base font-bold text-[#161614] tabular-nums shrink-0">
                        {formatPrice(item.price, profile.currencySymbol)}
                      </span>
                    </div>

                    <p className="text-sm text-[#57534E] leading-relaxed">{item.description}</p>

                    {item.dietaryLabels.length > 0 && (
                      <p className="text-xs font-medium text-[#161614]">
                        Dietary: {item.dietaryLabels.join(' · ')}
                      </p>
                    )}

                    {item.allergens && (
                      <p className="text-xs text-[#57534E]">Allergens: {item.allergens}</p>
                    )}
                  </div>
                </div>

                <div className="px-6 pb-6 pt-3 border-t border-[#161614]/[0.06] space-y-3">
                  {item.customizationOptions.length > 0 && item.isAvailable && (
                    <label className="block">
                      <span className="sr-only">Preparation option for {item.name}</span>
                      <select
                        value={activeOption}
                        onChange={(e) =>
                          setSelectedOptionsByDish((prev) => ({
                            ...prev,
                            [item.id]: e.target.value,
                          }))
                        }
                        className="w-full h-10 px-3 rounded-xl bg-white/90 border border-[#161614]/15 text-xs text-[#161614]"
                      >
                        {item.customizationOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  <div className="flex items-center justify-between gap-3">
                    {orderingSettings.mode === 'request' && item.isAvailable ? (
                      <button
                        type="button"
                        onClick={() => addToCart(item, 1, activeOption)}
                        className="w-full h-10 rounded-full bg-[#161614] text-[#FAF8F5] text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#2E2D29] transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        Add to Order Request
                      </button>
                    ) : orderingSettings.mode === 'external_provider' &&
                      orderingSettings.externalOrderingUrl ? (
                      <a
                        href={orderingSettings.externalOrderingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full h-10 rounded-full bg-[#161614] text-[#FAF8F5] text-xs font-semibold flex items-center justify-center hover:bg-[#2E2D29] transition-colors"
                      >
                        Order via {orderingSettings.externalProviderName || 'Partner'}
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => navigate('/reservations')}
                        className="w-full h-10 rounded-full bg-white/85 border border-[#161614]/15 text-[#161614] text-xs font-semibold hover:bg-white transition-colors"
                      >
                        Dine In — Book a Table
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
