// معيدك AK — Cloudflare Worker يشتغل على Workers AI
// محمي بمفتاح مشترك في متغير بيئة AI_SECRET، وبيتنادى من دالة فيرسل بس.

const MODELS = [
  '@cf/meta/llama-3.1-8b-instruct',
  '@cf/meta/llama-3-8b-instruct',
  '@cf/mistral/mistral-7b-instruct-v0.1'
];

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-AI-Secret'
};

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS }
  });
}

const SCHEMA_HINT = `رجّع JSON بالشكل ده بالظبط:
{"summary":["نقطة"],"sections":[{"title":"عنوان","idea":"فكرة في سطر","points":["نقطة"]}],"terms":[{"term":"مصطلح","line":"الجملة اللي بتعرّفه"}],"cards":[{"term":"مصطلح","meaning":"معنى مختصر"}],"questions":[{"type":"mcq","prompt":"سؤال فيه ______","options":["أ","ب","ج","د"],"answer":0,"explain":"سبب"},{"type":"tf","prompt":"جملة","answer":0,"explain":"سبب"},{"type":"short","prompt":"سؤال","answerText":"إجابة نموذجية","explain":"من فين في المحاضرة"}]}`;

function buildPrompt(title, text) {
  return `إنت مساعد دراسي عربي. اقرا نص المحاضرة اللي تحت وطلّع تحليل منظم بالعربي (المصطلحات الإنجليزية تسيبها إنجليزي).

قواعد:
- كل حاجة من النص نفسه. ممنوع تخترع معلومة مش في المحاضرة.
- الملخص من 5 لـ 8 نقط.
- الشرح: أقسام بعناوينها، ولكل قسم فكرة في سطر و2-4 نقاط.
- المصطلحات من 8 لـ 12، ومعاها الجملة اللي بتعرّفها.
- الأسئلة من 6 لـ 10 متنوعة (mcq و tf و short)، والإجابة من النص.
- كلام بسيط ومباشر من غير حشو.
- ${SCHEMA_HINT}
- رجّع JSON بس من غير أي كلام قبله أو بعده.

${title ? 'عنوان المحاضرة: ' + title + '\n' : ''}نص المحاضرة:
---
${text}
---`;
}

function extractJson(raw) {
  if (!raw) return null;
  let s = String(raw).trim();
  s = s.replace(/^```(?:json)?/i, '').replace(/```$/,'').trim();
  const start = s.indexOf('{');
  const end = s.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try { return JSON.parse(s.slice(start, end + 1)); } catch (e) { return null; }
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

    const secret = request.headers.get('X-AI-Secret') || '';
    if (!env.AI_SECRET || secret !== env.AI_SECRET) return json({ error: 'unauthorized' }, 401);

    let body = {};
    try { body = await request.json(); } catch (e) { return json({ error: 'bad_json' }, 400); }

    const text = String(body.text || '').slice(0, 40000).trim();
    const title = String(body.title || '').slice(0, 140);
    if (text.length < 200) return json({ error: 'text_short' }, 400);

    const prompt = buildPrompt(title, text);
    let lastError = null;

    for (const model of MODELS) {
      try {
        const out = await env.AI.run(model, {
          messages: [
            { role: 'system', content: 'إنت مساعد دراسي عربي بيرد بـ JSON صحيح بس.' },
            { role: 'user', content: prompt }
          ],
          max_tokens: 3000,
          temperature: 0.25
        });
        const raw = out && (out.response || out.result || '');
        const parsed = extractJson(raw);
        if (!parsed || !(parsed.summary || parsed.sections)) { lastError = 'bad_output'; continue; }
        return json({ ok: true, model, result: parsed });
      } catch (err) {
        lastError = String((err && err.message) || err).slice(0, 200);
      }
    }

    return json({ error: 'ai_failed', detail: lastError }, 502);
  }
};
