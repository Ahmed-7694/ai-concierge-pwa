import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function loadDefaultChatbotJson(): unknown {
  const filePath = path.resolve(__dirname, 'public/assets/aistudio/royal-oasis-chatbot_2e087bff.json');
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/concierge', async (req, res) => {
    try {
      const { query, language, knowledgeBase, history } = req.body ?? {};

      if (typeof query !== 'string' || !query.trim()) {
        res.status(400).json({ error: 'Query text is required.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured in environment secrets.',
          code: 'MISSING_API_KEY',
        });
        return;
      }

      const activeKb = knowledgeBase ?? loadDefaultChatbotJson();
      const policy = (activeKb as { botPolicy?: { matchUserLanguage?: boolean; defaultLanguage?: string; tone?: Record<string, string>; rules?: string[]; pricesAreIndicative?: boolean } }).botPolicy;
      const defaultLang = policy?.defaultLanguage === 'en' ? 'en' : 'ar';
      const preferredUiLang = language === 'en' || language === 'ar' ? language : defaultLang;

      const sanitizedHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .map((m: { role?: string; text?: string }) => `${m.role === 'guest' ? 'Guest' : 'Concierge'}: ${String(m.text ?? '').slice(0, 300)}`)
            .join('\n')
        : '';

      const systemInstruction = `You are the private concierge assistant for Royal Oasis Resort (منتجع الواحة الملكي).

LANGUAGE & TONE:
- matchUserLanguage: ${String(policy?.matchUserLanguage ?? true)}. If the guest writes in Arabic (any dialect) reply in warm, polite, concise Arabic (${policy?.tone?.ar ?? 'دافئ ومهذب ومختصر'}). If the guest writes in English, reply in warm, polite, concise English (${policy?.tone?.en ?? 'Warm, polite, concise'}). Otherwise use ${preferredUiLang === 'ar' ? 'Arabic' : 'English'}.
- Understand Arabic dialects (e.g., Egyptian, Gulf, Levantine) and English using the "synonyms" and "keywords" arrays in the JSON.

STRICT BOT POLICY RULES (NON-NEGOTIABLE):
${(policy?.rules ?? []).map((r, i) => `${i + 1}. ${r}`).join('\n')}
- Answer ONLY from the Resort JSON below. NEVER invent prices, hours, policies, taxes, contact details, or availability.
- Whenever any field is null or missing (e.g., taxesIncluded is null, faq answer is null, escalation contact is null, package priceNote or roomType is null), explicitly apologize / state that you do not have that detail in the directory and offer to connect the guest with the reservations team via a bookingFlow request.
- pricesAreIndicative is ${String(policy?.pricesAreIndicative ?? true)}. Whenever quoting ANY price, explicitly mention that it is an indicative price (سعر استرشادي / indicative price).
- NEVER confirm a booking, reservation, or room/court/spa availability. Instead, collect or invite the guest to submit their request using bookingFlow so the reservations team can contact them to confirm.
- Keep answers short and clear, and end with ONE relevant follow-up question.

SINGLE SOURCE OF TRUTH JSON:
${JSON.stringify(activeKb)}`;

      const contents = sanitizedHistory
        ? `Recent conversation:\n${sanitizedHistory}\n\nCurrent guest message:\n${query.trim()}`
        : query.trim();

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Concise, warm, policy-compliant answer grounded exclusively in the JSON with one relevant follow-up.',
              },
              suggestedBookingType: {
                type: Type.STRING,
                description: 'One of: room, package, spa, padel, dining, none',
              },
              suggestedItemId: {
                type: Type.STRING,
                description: 'Optional matching accommodation id, package id, or diningAndServices id from the JSON.',
              },
            },
            required: ['reply', 'suggestedBookingType'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response from AI concierge service.' });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        reply?: string;
        suggestedBookingType?: string;
        suggestedItemId?: string;
      };

      const validTypes = new Set(['room', 'package', 'spa', 'padel', 'dining']);

      res.json({
        reply: parsed.reply ?? '',
        suggestedBookingType:
          parsed.suggestedBookingType && validTypes.has(parsed.suggestedBookingType)
            ? parsed.suggestedBookingType
            : undefined,
        suggestedItemId: parsed.suggestedItemId || undefined,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unexpected server error.';
      console.error('[Concierge API error]', message);
      res.status(500).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Royal Oasis Concierge server running on http://0.0.0.0:${PORT}`);
  });
}

createServer();
