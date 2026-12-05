import sourceChatbotData from '../../public/assets/aistudio/royal-oasis-chatbot_2e087bff.json';
import {
  GuestRequest,
  RequestStatus,
  RoyalOasisChatbotData,
} from '../types/resort';

const KB_STORAGE_KEY = 'royal_oasis_chatbot_kb_v2';
const REQUESTS_STORAGE_KEY = 'royal_oasis_booking_requests_v2';

export function getDefaultKnowledgeBase(): RoyalOasisChatbotData {
  return JSON.parse(JSON.stringify(sourceChatbotData)) as RoyalOasisChatbotData;
}

export function loadKnowledgeBase(): RoyalOasisChatbotData {
  try {
    const raw = localStorage.getItem(KB_STORAGE_KEY);
    if (!raw) {
      return getDefaultKnowledgeBase();
    }
    const parsed = JSON.parse(raw) as Partial<RoyalOasisChatbotData>;
    const fallback = getDefaultKnowledgeBase();
    return {
      resort: parsed.resort ?? fallback.resort,
      botPolicy: parsed.botPolicy ?? fallback.botPolicy,
      bookingFlow: parsed.bookingFlow ?? fallback.bookingFlow,
      accommodations: Array.isArray(parsed.accommodations)
        ? parsed.accommodations
        : fallback.accommodations,
      packages: Array.isArray(parsed.packages) ? parsed.packages : fallback.packages,
      diningAndServices: Array.isArray(parsed.diningAndServices)
        ? parsed.diningAndServices
        : fallback.diningAndServices,
      faq: Array.isArray(parsed.faq) ? parsed.faq : fallback.faq,
      quickReplies: Array.isArray(parsed.quickReplies)
        ? parsed.quickReplies
        : fallback.quickReplies,
      _todoBeforeLaunch: parsed._todoBeforeLaunch ?? fallback._todoBeforeLaunch,
    };
  } catch {
    return getDefaultKnowledgeBase();
  }
}

export function saveKnowledgeBase(kb: RoyalOasisChatbotData): void {
  localStorage.setItem(KB_STORAGE_KEY, JSON.stringify(kb));
}

export function resetKnowledgeBase(): RoyalOasisChatbotData {
  const fresh = getDefaultKnowledgeBase();
  saveKnowledgeBase(fresh);
  return fresh;
}

export function loadGuestRequests(): GuestRequest[] {
  try {
    const raw = localStorage.getItem(REQUESTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as GuestRequest[]) : [];
  } catch {
    return [];
  }
}

export function saveGuestRequest(
  request: Omit<GuestRequest, 'id' | 'referenceCode' | 'createdAt' | 'status'>
): GuestRequest {
  const existing = loadGuestRequests();
  const randomCode = Math.floor(1000 + Math.random() * 9000);
  const newRecord: GuestRequest = {
    ...request,
    id: `req-${Date.now()}-${randomCode}`,
    referenceCode: `RO-${randomCode}`,
    createdAt: new Date().toISOString(),
    status: 'pending_staff_review',
  };
  const updated = [newRecord, ...existing];
  localStorage.setItem(REQUESTS_STORAGE_KEY, JSON.stringify(updated));
  return newRecord;
}

export function updateGuestRequest(
  id: string,
  updates: { status?: RequestStatus; staffNote?: string }
): GuestRequest[] {
  const existing = loadGuestRequests();
  const updated = existing.map((req) =>
    req.id === id
      ? {
          ...req,
          ...(updates.status ? { status: updates.status } : {}),
          ...(updates.staffNote !== undefined ? { staffNote: updates.staffNote } : {}),
        }
      : req
  );
  localStorage.setItem(REQUESTS_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export function deleteGuestRequest(id: string): GuestRequest[] {
  const existing = loadGuestRequests();
  const updated = existing.filter((req) => req.id !== id);
  localStorage.setItem(REQUESTS_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}
