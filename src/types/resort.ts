export type Language = 'ar' | 'en';

export interface LocalizedText {
  ar: string;
  en: string;
}

export interface LocalizedNullableText {
  ar: string | null;
  en: string | null;
}

export interface LocalizedList {
  ar: string[];
  en: string[];
}

export interface ResortTheme {
  primary: string;
  surface: string;
  accent: string;
}

export interface ResortConfig {
  id: string;
  currency: string;
  taxesIncluded: boolean | null;
  timezone: string;
  theme: ResortTheme;
  name: LocalizedText;
  tagline: LocalizedText;
}

export interface EscalationConfig {
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  hours: string | null;
}

export interface BotPolicy {
  defaultLanguage: Language;
  matchUserLanguage: boolean;
  tone: LocalizedText;
  rules: string[];
  pricesAreIndicative: boolean;
  escalation: EscalationConfig;
}

export type BookingRequestType = 'room' | 'package' | 'spa' | 'padel' | 'dining';

export interface BookingFlowConfig {
  supportedRequests: BookingRequestType[];
  requiredFields: Record<BookingRequestType, string[]>;
  destination: string | null;
  confirmationMessage: LocalizedText;
}

export interface AccommodationItem {
  id: string;
  synonyms: LocalizedList;
  type: LocalizedText;
  title: LocalizedText;
  indicativePricePerNight: number;
  areaSqm: number;
  maxGuests: number;
  image?: string | null;
  features: LocalizedList;
}

export interface PackageItem {
  id: string;
  synonyms: LocalizedList;
  title: LocalizedText;
  indicativePrice: number;
  priceNote: string | null;
  roomType?: string | null;
  durationNights: number;
  image?: string | null;
  details: LocalizedList;
}

export type ServiceCategoryType = 'dining' | 'wellness' | 'recreation';

export interface DiningServiceItem {
  id: string;
  category: ServiceCategoryType;
  bookable?: boolean;
  bookingType?: BookingRequestType;
  synonyms: LocalizedList;
  name: LocalizedText;
  hours: {
    open: string;
    close: string;
    crossesMidnight: boolean;
  };
  hoursDisplay: LocalizedText;
  details: LocalizedText;
}

export interface FaqItem {
  id: string;
  keywords: LocalizedList;
  answer: LocalizedNullableText;
}

export interface QuickReplyItem {
  id: string;
  ar: string;
  en: string;
}

export interface RoyalOasisChatbotData {
  resort: ResortConfig;
  botPolicy: BotPolicy;
  bookingFlow: BookingFlowConfig;
  accommodations: AccommodationItem[];
  packages: PackageItem[];
  diningAndServices: DiningServiceItem[];
  faq: FaqItem[];
  quickReplies: QuickReplyItem[];
  _todoBeforeLaunch?: string[];
}

export type RequestStatus = 'pending_staff_review' | 'in_progress' | 'handled_by_staff';

export interface GuestRequest {
  id: string;
  referenceCode: string;
  createdAt: string;
  requestType: BookingRequestType;
  guestName: string;
  phone: string;
  guests?: number;
  checkIn?: string;
  checkOut?: string;
  accommodationId?: string;
  packageId?: string;
  date?: string;
  time?: string;
  treatment?: string;
  durationHours?: number;
  needsCoach?: boolean;
  venueId?: string;
  notes?: string;
  status: RequestStatus;
  staffNote?: string;
  language: Language;
}

export interface ChatMessage {
  id: string;
  role: 'concierge' | 'guest';
  text: string;
  timestamp: string;
  source?: 'ai' | 'knowledge_base' | 'system';
  suggestedBookingType?: BookingRequestType;
  suggestedItemId?: string;
}
