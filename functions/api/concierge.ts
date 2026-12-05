/**
 * Cloudflare Pages Function / Worker Endpoint for `/api/concierge`
 *
 * Deployment instructions (Cloudflare Pages):
 * - Because this file lives at `functions/api/concierge.ts`, Cloudflare Pages automatically
 *   serves it at `/api/concierge` alongside the built `dist/` static SPA.
 * - Configure the server-side secret `GEMINI_API_KEY` in Cloudflare Pages:
 *   Dashboard -> Workers & Pages -> Your Project -> Settings -> Environment Variables -> Add `GEMINI_API_KEY` (Secret).
 * - Never expose `GEMINI_API_KEY` in frontend code or `VITE_*` variables.
 * - If deploying this file as a standalone Cloudflare Worker, set `VITE_CONCIERGE_API_URL`
 *   in your frontend build environment to the Worker URL (e.g., `https://your-worker.workers.dev/api/concierge`).
 */

interface WorkerEnv {
  GEMINI_API_KEY?: string;
}

interface CloudflarePagesContext {
  request: Request;
  env: WorkerEnv;
}

interface ConciergeRequestPayload {
  query?: string;
  language?: 'ar' | 'en';
  kb?: Record<string, unknown>;
  knowledgeBase?: Record<string, unknown>;
  history?: Array<{ role?: string; text?: string }>;
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
    },
  });
}

export async function onRequestOptions(): Promise<Response> {
  return new Response(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

export async function onRequestPost(context: CloudflarePagesContext): Promise<Response> {
  return handleConciergeRequest(context.request, context.env);
}

export async function handleConciergeRequest(
  request: Request,
  env: WorkerEnv
): Promise<Response> {
  try {
    const body = (await request.json().catch(() => ({}))) as ConciergeRequestPayload;
    const query = typeof body.query === 'string' ? body.query.trim() : '';

    if (!query) {
      return jsonResponse({ error: 'Query text is required.' }, 400);
    }

    const apiKey = env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return jsonResponse({ fallback: true, reason: 'missing_api_key' }, 200);
    }

    const activeKb = body.kb ?? body.knowledgeBase ?? {};
    const policy = (
      activeKb as {
        botPolicy?: {
          matchUserLanguage?: boolean;
          defaultLanguage?: string;
          tone?: Record<string, string>;
          rules?: string[];
          pricesAreIndicative?: boolean;
        };
      }
    ).botPolicy;

    const defaultLang = policy?.defaultLanguage === 'en' ? 'en' : 'ar';
    const preferredUiLang = body.language === 'en' || body.language === 'ar' ? body.language : defaultLang;

    const sanitizedHistory = Array.isArray(body.history)
      ? body.history
          .slice(-6)
          .map(
            (m) =>
              `${m.role === 'guest' ? 'Guest' : 'Concierge'}: ${String(m.text ?? '').slice(0, 300)}`
          )
          .join('\n')
      : '';

    const systemInstruction = `You are the private concierge assistant for Royal Oasis Resort (منتجع الواحة الملكي).

LANGUAGE & TONE:
- matchUserLanguage: ${String(policy?.matchUserLanguage ?? true)}. If the guest writes in Arabic (any dialect) reply in warm, polite, concise Arabic (${policy?.tone?.ar ?? 'دافئ ومهذب ومختصر'}). If the guest writes in English, reply in warm, polite, concise English (${policy?.tone?.en ?? 'Warm, polite, concise'}). Otherwise use ${preferredUiLang === 'ar' ? 'Arabic' : 'English'}.
- Understand Arabic dialects (e.g., Egyptian, Gulf, Levantine) and English using the "synonyms" and "keywords" arrays in the directory JSON.

STRICT BOT POLICY RULES (NON-NEGOTIABLE):
${(policy?.rules ?? []).map((r, i) => `${i + 1}. ${r}`).join('\n')}
- Answer ONLY from the Resort JSON below. NEVER invent prices, hours, policies, taxes, contact details, or availability.
- Whenever a detail is missing or null in the directory, apologize politely without mentioning technical terms like "null", state that this detail is not currently listed in the directory, and invite the guest to connect with the reservations team via a booking request.
- pricesAreIndicative is ${String(policy?.pricesAreIndicative ?? true)}. Whenever quoting ANY price, explicitly state that it is an indicative price (سعر استرشادي / indicative price).
- NEVER confirm a booking, reservation, or room/court/spa availability. Invite the guest to submit a request so the reservations team can follow up and confirm.
- Keep responses concise, helpful, and end with ONE relevant follow-up question.

RESORT DIRECTORY JSON:
${JSON.stringify(activeKb)}`;

    const userPrompt = sanitizedHistory
      ? `Recent conversation:\n${sanitizedHistory}\n\nCurrent guest message:\n${query}`
      : query;

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;

    const upstream = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemInstruction }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature: 0.3,
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              reply: {
                type: 'STRING',
                description:
                  'Concise, warm, policy-compliant answer grounded exclusively in the directory JSON with one relevant follow-up.',
              },
              suggestedBookingType: {
                type: 'STRING',
                description: 'One of: room, package, spa, padel, dining, none',
              },
              suggestedItemId: {
                type: 'STRING',
                description:
                  'Optional matching accommodation id, package id, or diningAndServices id from the JSON.',
              },
            },
            required: ['reply', 'suggestedBookingType'],
          },
        },
      }),
    });

    if (!upstream.ok) {
      return jsonResponse(
        { fallback: true, reason: `upstream_${upstream.status}` },
        200
      );
    }

    const geminiData = (await upstream.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
    if (!rawText) {
      return jsonResponse({ fallback: true, reason: 'empty_ai_response' }, 200);
    }

    const parsed = JSON.parse(rawText) as {
      reply?: string;
      suggestedBookingType?: string;
      suggestedItemId?: string;
    };

    const validTypes = new Set(['room', 'package', 'spa', 'padel', 'dining']);

    if (!parsed.reply?.trim()) {
      return jsonResponse({ fallback: true, reason: 'empty_reply' }, 200);
    }

    return jsonResponse({
      reply: parsed.reply.trim(),
      suggestedBookingType:
        parsed.suggestedBookingType && validTypes.has(parsed.suggestedBookingType)
          ? parsed.suggestedBookingType
          : undefined,
      suggestedItemId: parsed.suggestedItemId || undefined,
    });
  } catch {
    return jsonResponse({ fallback: true, reason: 'worker_fallback' }, 200);
  }
}

// Standalone Cloudflare Worker default export for `wrangler deploy functions/api/concierge.ts`
export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return onRequestOptions();
    }
    if (request.method === 'POST') {
      return handleConciergeRequest(request, env);
    }
    return jsonResponse({ error: 'Method not allowed' }, 405);
  },
};
