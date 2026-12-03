import { ArrowRight } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { GENERATED_IMAGES } from '../data/defaultStore';
import { useSeo } from '../lib/seo';
import { DishImage } from '../components/DishImage';

export function AboutPage() {
  const { siteData, navigate } = useSite();
  const { profile } = siteData;

  useSeo({
    title: `About Us — ${profile.restaurantName}`,
    description: `Learn about the culinary philosophy, kitchen team, and dining room atmosphere at ${profile.restaurantName}.`,
    path: '/about',
    siteData,
  });

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 pt-8 sm:pt-12 space-y-12">
      {/* Intro Hero */}
      <section className="glass-surface rounded-[32px] p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs font-medium text-[#57534E]">
            {profile.restaurantType} · {profile.cuisine}
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#161614] text-balance">
            {profile.storyTitle}
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
            {profile.storyBody}
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('/reservations')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#161614] text-[#FAF8F5] text-sm font-semibold hover:bg-[#2E2D29] transition-colors"
            >
              Book a Table
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/menu')}
              className="px-6 py-3 rounded-full bg-white/85 border border-[#161614]/15 text-sm font-semibold text-[#161614] hover:bg-white transition-colors"
            >
              Explore Menu
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="aspect-[16/10] rounded-3xl overflow-hidden border border-white/80 shadow-lg">
            <DishImage
              src={GENERATED_IMAGES.interior}
              alt="Sunlit restaurant dining room interior"
              titleFallback="Dining Room"
              lazy={false}
            />
          </div>
        </div>
      </section>

      {/* Philosophy & Cooking Style */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <article className="glass-card rounded-3xl p-8 space-y-3">
          <p className="text-xs font-medium text-[#57534E]">01. Ingredient Approach</p>
          <h2 className="font-display text-2xl font-bold text-[#161614]">
            Our Culinary Philosophy
          </h2>
          <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
            {profile.philosophyBody}
          </p>
        </article>

        <article className="glass-card rounded-3xl p-8 space-y-3">
          <p className="text-xs font-medium text-[#57534E]">02. Technique &amp; Craft</p>
          <h2 className="font-display text-2xl font-bold text-[#161614]">
            Cuisine &amp; Cooking Style
          </h2>
          <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
            {profile.cookingStyleBody}
          </p>
        </article>
      </section>

      {/* Team & Kitchen Pass */}
      <section className="glass-surface rounded-[32px] p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-5">
          <div className="aspect-[4/3] rounded-3xl overflow-hidden border border-white/80 shadow-md">
            <DishImage
              src={GENERATED_IMAGES.chefCraft}
              alt="Head chef plating a dish at the open kitchen pass"
              titleFallback="Kitchen Team"
            />
          </div>
        </div>
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#57534E]">The People Behind the Pass</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#161614]">
              Culinary &amp; Hospitality Team
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {profile.teamMembers.map((member) => (
              <div
                key={member.id}
                className="rounded-2xl bg-white/75 border border-[#161614]/[0.06] p-5 space-y-2"
              >
                <p className="text-xs text-[#57534E]">{member.role}</p>
                <h3 className="font-display text-lg font-bold text-[#161614]">{member.name}</h3>
                <p className="text-sm text-[#57534E] leading-relaxed">{member.bio}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
