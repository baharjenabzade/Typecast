// One Gemini call, tried on each model of a list in turn: when a model is busy or out of free
// quota, the next one gets the request. Returns the reply's text (thoughts skipped) and the model.
const RETRY = new Set([429, 500, 503]);

export const modelList = (value) => value.split(',').map((m) => m.trim()).filter(Boolean);

export async function generate(models, body, key) {
  let r, data, model;
  for (model of models) {
    r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(body),
    });
    data = await r.json().catch(() => ({ error: { message: `Gemini returned ${r.status} with a non-JSON page (often a region block: check your network or proxy).` } }));
    if (!RETRY.has(r.status)) break;
  }
  if (!r.ok) throw new Error(data?.error?.message || `Gemini returned ${r.status}.`);
  const text = data?.candidates?.[0]?.content?.parts?.find((p) => p.text && !p.thought)?.text;
  if (!text) throw new Error(`${model} returned no text.`);
  return { text, model };
}
