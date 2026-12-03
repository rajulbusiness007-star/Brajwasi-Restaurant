export type DietaryLabel = 'Vegetarian' | 'Vegan' | 'Gluten-Free' | 'Dairy-Free' | 'Spicy';

export type DayKey =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export interface OpeningDay {
  day: DayKey;
  label: string;
  isOpen: boolean;
  openTime: string; // HH:MM (24h)
  closeTime: string; // HH:MM (24h)
}

export interface MenuItem {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number | null; // null displays "[Price TBD]" so prices are never fabricated
  imageUrl: string;
  dietaryLabels: DietaryLabel[];
  allergens: string;
  isSignature: boolean;
  isChefRecommended: boolean;
  isAvailable: boolean;
  isSeasonal: boolean;
  customizationOptions: string[];
}

export interface GalleryPhoto {
  id: string;
  title: string;
  category: 'Dishes' | 'Kitchen' | 'Interior' | 'Events';
  imageUrl: string;
  altText: string;
  caption: string;
}

export interface GuestReview {
  id: string;
  authorName: string;
  rating: number;
  source: string;
  dateText: string;
  comment: string;
}

export interface SpecialOffer {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  validUntil: string;
  ctaLabel: string;
  ctaHref: string;
}

export interface FaqEntry {
  id: string;
  question: string;
  answer: string;
  confirmedByOwner: boolean;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  bio: string;
}

export interface RestaurantProfile {
  restaurantName: string;
  restaurantType: string;
  cuisine: string;
  heroHeadline: string;
  heroIntro: string;
  storyTitle: string;
  storyBody: string;
  philosophyBody: string;
  cookingStyleBody: string;
  experienceSummary: string;
  differentiators: { title: string; detail: string }[];
  address: string;
  city: string;
  postalCode: string;
  country: string;
  mapQuery: string;
  directionsUrl: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  openingHoursSummary: string;
  openingHoursVerified: boolean;
  averagePriceRange: string;
  currencySymbol: string;
  currencyCode: string;
  menuPdfUrl: string;
  googleReviewsUrl: string;
  instagramUrl: string;
  facebookUrl: string;
  privacyJurisdiction: string;
  teamMembers: TeamMember[];
}

export interface ReservationSettings {
  mode: 'custom_enquiry' | 'auto_confirm_capacity' | 'external_provider';
  externalBookingUrl: string;
  externalProviderName: string;
  maxGuestsPerBooking: number;
  maxCoversPerSlot: number;
  slotIntervalMinutes: number;
  minLeadMinutes: number;
  cancellationNotice: string;
  openingHours: OpeningDay[];
}

export interface OnlineOrderingSettings {
  mode: 'request' | 'external_provider' | 'disabled';
  externalOrderingUrl: string;
  externalProviderName: string;
  supportsPickup: boolean;
  supportsDelivery: boolean;
  taxRatePercent: number;
  deliveryFee: number;
  estimatedPrepMinutes: number;
  paymentNotice: string;
}

export interface PublicSiteData {
  profile: RestaurantProfile;
  reservationSettings: ReservationSettings;
  orderingSettings: OnlineOrderingSettings;
  categories: string[];
  menuItems: MenuItem[];
  gallery: GalleryPhoto[];
  reviews: GuestReview[];
  offers: SpecialOffer[];
  faqs: FaqEntry[];
}

export interface ReservationRecord {
  id: string;
  referenceCode: string;
  customerName: string;
  email: string;
  phone: string;
  guests: number;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  occasion: string;
  specialRequests: string;
  status: 'pending_confirmation' | 'confirmed' | 'cancelled' | 'declined';
  createdAt: string;
  updatedAt: string;
}

export interface OrderItemInput {
  menuItemId: string;
  quantity: number;
  selectedOption?: string;
  notes?: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  fulfillmentType: 'pickup' | 'delivery';
  customerName: string;
  email: string;
  phone: string;
  deliveryAddress: string;
  notes: string;
  items: {
    menuItemId: string;
    name: string;
    unitPrice: number | null;
    quantity: number;
    selectedOption?: string;
    notes?: string;
  }[];
  subtotal: number;
  taxAmount: number;
  deliveryFee: number;
  total: number;
  hasUnpricedItems: boolean;
  status: 'pending_confirmation' | 'accepted' | 'preparing' | 'ready' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface ContactEnquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: 'new' | 'replied' | 'archived';
  createdAt: string;
}

export interface SlotAvailability {
  time: string;
  label: string;
  bookedCovers: number;
  remainingCovers: number;
  available: boolean;
}
