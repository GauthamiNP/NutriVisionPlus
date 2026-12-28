import * as ImageManipulator from 'expo-image-manipulator';
import { FOODS, FOODS_BY_LABEL } from './foods';

export type Prediction = { foodId: number; prob: number };
export type Prepared = { recognitionBase64: string; thumb: string };

/**
 * Dish recognition behind one function, so a trained EfficientNetB0 endpoint can replace it later.
 * Today it asks a vision AI model (Gemini free tier, or Claude) to pick from the 101 Food-101 labels only.
 */

/** Square-crops the photo, then makes a 512px copy for recognition and a 224px thumbnail to keep. */
export async function preparePhoto(uri: string, width: number, height: number): Promise<Prepared> {
  const side = Math.min(width, height);
  const crop = { originX: (width - side) / 2, originY: (height - side) / 2, width: side, height: side };
  const big = await ImageManipulator.manipulateAsync(uri, [{ crop }, { resize: { width: 512, height: 512 } }], {
    compress: 0.8,
    format: ImageManipulator.SaveFormat.JPEG,
    base64: true,
  });
  const small = await ImageManipulator.manipulateAsync(big.uri, [{ resize: { width: 224, height: 224 } }], {
    compress: 0.7,
    format: ImageManipulator.SaveFormat.JPEG,
    base64: true,
  });
  return { recognitionBase64: big.base64!, thumb: `data:image/jpeg;base64,${small.base64}` };
}

export class RecognitionError extends Error {}

/** Google Gemini (free tier from Google AI Studio). Tried in order. */
export const GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
/** Used instead when the pasted key is an Anthropic key (sk-ant-…). */
export const CLAUDE_MODEL = 'claude-haiku-5-5';

const prompt = () => `You are a food classifier trained on Food-101. Classify the single dish in the photo into the allowed labels only.
Allowed labels: ${FOODS.map((f) => f.label).join(', ')}
Reply with JSON only, no prose: {"predictions":[{"label":"<label>","prob":<0..1>}, ...]} with exactly 3 different labels, most likely first, probabilities summing to at most 1. If the photo shows no food, use low probabilities.`;

async function post(url: string, headers: Record<string, string>, body: unknown): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30_000);
  try {
    return await fetch(url, { method: 'POST', signal: controller.signal, headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
  } catch {
    throw new RecognitionError("Couldn't reach the recognizer. Check your connection and try again.");
  } finally {
    clearTimeout(timer);
  }
}

function check(res: Response) {
  if (res.status === 400 || res.status === 401 || res.status === 403) throw new RecognitionError('Your AI key was not accepted. Check it in Profile.');
  if (res.status === 429) throw new RecognitionError("You've hit today's free scanning limit. Try again later, or search by name.");
  if (!res.ok) throw new RecognitionError(`The recognizer is busy (error ${res.status}). Try again in a moment.`);
}

async function askGemini(base64: string, key: string): Promise<string> {
  let last: Response | null = null;
  for (const model of GEMINI_MODELS) {
    const res = await post(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { 'x-goog-api-key': key }, {
      contents: [{ role: 'user', parts: [{ inline_data: { mime_type: 'image/jpeg', data: base64 } }, { text: prompt() }] }],
      generationConfig: { temperature: 0, maxOutputTokens: 300, responseMimeType: 'application/json' },
    });
    if (res.status === 404 || res.status >= 500) {
      last = res; // model retired or busy: try the next one
      continue;
    }
    check(res);
    const data = await res.json();
    return (data.candidates?.[0]?.content?.parts ?? []).map((p: any) => p.text ?? '').join('');
  }
  check(last!);
  return '';
}

async function askClaude(base64: string, key: string): Promise<string> {
  const res = await post('https://api.anthropic.com/v1/messages', { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, {
    model: CLAUDE_MODEL,
    max_tokens: 200,
    temperature: 0,
    messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: base64 } }, { type: 'text', text: prompt() }] }],
  });
  check(res);
  const data = await res.json();
  return (data.content ?? []).map((b: any) => (b.type === 'text' ? b.text : '')).join('');
}

export async function recognize(base64: string, apiKey: string): Promise<Prediction[]> {
  if (!apiKey) throw new RecognitionError('Add your free AI key in Profile to identify photos. You can still search by name.');
  const text = apiKey.startsWith('sk-ant-') ? await askClaude(base64, apiKey) : await askGemini(base64, apiKey);
  const preds = parse(text);
  if (!preds.length) throw new RecognitionError("We couldn't recognize a dish. Try a closer photo, or search by name.");
  return preds;
}

export function parse(text: string): Prediction[] {
  const s = text.indexOf('{'), e = text.lastIndexOf('}');
  if (s < 0 || e < s) return [];
  try {
    const items: { label: string; prob: number }[] = JSON.parse(text.slice(s, e + 1)).predictions ?? [];
    const seen = new Set<number>();
    const out: Prediction[] = [];
    for (const it of items) {
      const f = FOODS_BY_LABEL.get(String(it.label).trim().toLowerCase().replace(/ /g, '_'));
      if (!f || seen.has(f.id)) continue;
      seen.add(f.id);
      out.push({ foodId: f.id, prob: Math.max(0, Math.min(1, Number(it.prob) || 0)) });
    }
    return out.sort((a, b) => b.prob - a.prob).slice(0, 3);
  } catch {
    return [];
  }
}
