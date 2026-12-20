// Mo3eedak — Amer Karim — Cloudflare Pages Function (advanced mode)
// بيخدم الملفات الثابتة من ASSETS، وبيعالج /api/analyze بـ Workers AI (binding اسمه AI).
// التلخيص مقسوم ٤ أجزاء كل واحد رد قصير وسريع: summary / explain / terms / questions

const MODELS = ['@cf/meta/llama-3.2-3b-instruct', '@cf/meta/llama-3.3-70b-instruct-fp8-fast'];
const MAX_TOKENS = { summary: 700, explain: 900, terms: 900, questions: 1200 };

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS }
  });
}

const BASE = `إنت مساعد دراسي عربي. هتقرا نص محاضرة وترجّع النتيجة بالعربي بس (المصطلحات الإنجليزية تسيبها إنجليزي).
قواعد: كل حاجة من النص نفسه، ممنوع تخترع معلومة. كلام بسيط من غير حشو. التزم بشكل الرد المطلوب بالحرف، ومفيش أي كلام زيادة.`;

const JSON_PARTS = {};
const JSON_RULE = '\nشكل الرد: JSON صحيح بس، يبدأ بـ { وينتهي بـ }، ومفيش أي كلام قبله أو بعده.';

const PARTS = {
  summary: {
    schema: 'قائمة نقط، كل نقطة في سطر لوحدها تبدأ بـ "- "',
    ask: 'لخّص المحاضرة في 5 لـ 6 نقط قصيرة، كل نقطة جملة واحدة من النص. اكتب كل نقطة في سطر لوحدها يبدأ بـ "- ". ممنوع أي كلام قبل القائمة أو بعدها.'
  },
  explain: {
    schema: 'لكل قسم: سطر عنوان يبدأ بـ "## "، وبعده 2 لـ 3 نقط كل نقطة سطر يبدأ بـ "- "',
    ask: 'قسّم المحاضرة لأقسامها الطبيعية (2 لـ 4 أقسام). لكل قسم اكتب سطر عنوان قصير يبدأ بـ "## "، وبعده 2 لـ 3 نقط من النص كل نقطة في سطر يبدأ بـ "- ". ممنوع أي كلام قبل أو بعد.'
  },
  terms: {
    schema: 'كل مصطلح في سطر لوحده بالشكل ده: المصطلح :: الجملة اللي بتعرّفه من المحاضرة',
    ask: 'طلّع 8 لـ 10 مصطلحات مهمة من المحاضرة. كل مصطلح في سطر لوحده، وبعده " :: " وبعده الجملة اللي بتعرّفه من النص. ممنوع أي كلام قبل القائمة أو بعدها.'
  },
  questions: {
    schema: 'أسئلة مرقّمة. كل سؤال: سطر السؤال، وبعده اختياراته (أ) ب) ج) د)) لو اختيار من متعدد، وبعده سطر "الإجابة: " فيه الحرف الصح أو "صح"/"خطأ" أو نص الإجابة، وبعده سطر "ليه: " فيه السبب من النص',
    ask: 'اعمل 5 لـ 6 أسئلة مراجعة: 3 أو 4 اختيار من متعدد (السؤال فيه ______ والاختيارات أ) ب) ج) د))، وواحد صح/خطأ (من غير اختيارات)، وواحد مقالي قصير. رقّم كل سؤال. الإجابة دايمًا من النص.'
  }
};

function buildPrompt(part, title, text) {
  const p = PARTS[part] || PARTS.summary;
  return `${BASE}
${JSON_PARTS[part] ? JSON_RULE : ''}

المطلوب: ${p.ask}
شكل الرد: ${p.schema}

${title ? 'عنوان المحاضرة: ' + title + '\n' : ''}نص المحاضرة:
---
${text}
---`;
}

function extractJson(raw) {
  if (!raw) return null;
  let s = String(raw).trim().replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
  const a = s.indexOf('{');
  if (a === -1) return null;
  let body = s.slice(a);
  const attempts = [];
  const lastBrace = body.lastIndexOf('}');
  if (lastBrace > 0) attempts.push(body.slice(0, lastBrace + 1));
  attempts.push(body);
  for (const cand of attempts) {
    try { return JSON.parse(cand); } catch (e) {}
    // إصلاح بسيط: فواصل زائدة + قوس ناقص في الآخر
    const cleaned = cand.replace(/,\s*([}\]])/g, '$1').replace(/,\s*$/, '');
    try { return JSON.parse(cleaned); } catch (e) {}
    try { return JSON.parse(cleaned + ']}'.slice(0, 2)); } catch (e) {}
    try { return JSON.parse(cleaned + ']}'); } catch (e) {}
  }
  return null;
}

function extractArray(raw) {
  const s = String(raw || '').trim();
  const a = s.indexOf('['), b = s.lastIndexOf(']');
  if (a === -1 || b === -1 || b <= a) return null;
  try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { return null; }
}

function wrapArray(part, arr) {
  if (!Array.isArray(arr) || !arr.length) return null;
  if (part === 'summary') return { summary: arr.map(String) };
  if (part === 'terms') {
    const terms = arr.map(function (x) { return typeof x === 'string' ? { term: x, line: '' } : x; });
    return { terms: terms, cards: terms.map(function (t) { return { term: t.term, meaning: t.line || '' }; }) };
  }
  if (part === 'questions') return { questions: arr };
  if (part === 'explain') {
    const sections = arr.map(function (x) {
      if (typeof x === 'string') return { title: x, points: [] };
      return { title: x.title || x.name || 'قسم', idea: x.idea || '', points: x.points || [] };
    });
    return { sections: sections };
  }
  return null;
}

function cleanLines(raw) {
  return String(raw || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
}

function parseSummaryText(raw) {
  const lines = cleanLines(raw).map(function (l) {
    return l.replace(/^\s*(?:[-*\u2022]|\d+[.)\u0660-\u0669]+)\s*/, '').trim();
  }).filter(function (l) { return l.length > 20 && l.indexOf('{') === -1 && l.indexOf('}') === -1 && l.indexOf('##') !== 0; });
  if (!lines.length) return null;
  return { summary: lines.slice(0, 6) };
}

function parseSectionsText(raw) {
  const lines = cleanLines(raw);
  const out = [];
  let cur = null;
  lines.forEach(function (l) {
    const h = l.match(/^#{1,3}\s*(.+)$/) || l.match(/^\*\*(.+?)\*\*:?$/);
    if (h) {
      cur = { title: h[1].replace(/[*#]/g, '').trim().slice(0, 80), idea: '', points: [] };
      out.push(cur);
      return;
    }
    const b = l.replace(/^\s*(?:[-*\u2022]|\d+[.)])\s*/, '').trim();
    if (b.length > 12) {
      if (!cur) { cur = { title: 'المحاضرة', idea: '', points: [] }; out.push(cur); }
      cur.points.push(b);
    }
  });
  const clean = out.filter(function (s) { return s.title && s.points.length; }).slice(0, 4);
  if (!clean.length) return null;
  return { sections: clean.map(function (s) { return { title: s.title, idea: s.idea, points: s.points.slice(0, 4) }; }) };
}

function parseTermsText(raw) {
  const lines = cleanLines(raw);
  const out = [];
  const seen = {};
  lines.forEach(function (l) {
    const clean = l.replace(/^\s*(?:[-*\u2022]|\d+\s*[.)\-:\uFF1A]?)\s*/, '').replace(/[*_`]/g, '').trim();
    const parts = clean.split(/\s*::\s*/);
    if (parts.length < 2) return;
    const term = parts[0].trim().slice(0, 60);
    const line = parts.slice(1).join(' :: ').trim();
    if (!term || term.length > 60 || line.length < 6) return;
    const k = term.toLowerCase();
    if (seen[k]) return;
    seen[k] = 1;
    out.push({ term: term, line: line });
  });
  if (!out.length) return null;
  const terms = out.slice(0, 10);
  return { terms: terms, cards: terms.map(function (t) { return { term: t.term, meaning: t.line }; }) };
}

function parseQuestionsText(raw) {
  const lines = cleanLines(raw);
  const out = [];
  let cur = null;
  const letters = ['أ', 'ب', 'ج', 'د', 'a', 'b', 'c', 'd'];
  lines.forEach(function (l) {
    let m = l.match(/^\d+\s*[)\-.]\s*(.+)$/) || l.match(/^(?:س|سؤال|Q)\s*[:\uFF1A]\s*(.+)$/i);
    if (m) { cur = { type: 'mcq', prompt: m[1].trim(), options: [], answer: 0, explain: '' }; out.push(cur); return; }
    if (!cur) return;
    m = l.match(/^(?:الإجابة|الجواب|ANS|Answer)\s*[:\uFF1A]\s*(.+)$/i);
    if (m) {
      const a = m[1].trim();
      let idx = -1;
      for (let i = 0; i < cur.options.length; i++) {
        if (a === letters[i] || a.indexOf(letters[i]) === 0 || a === cur.options[i]) { idx = i; break; }
      }
      if (idx >= 0) { cur.answer = idx; }
      else if (/^(صح|صحیح|true|0)/.test(a)) { cur.type = 'tf'; cur.answer = 0; }
      else if (/^(خطأ|خطا|false|1)/.test(a)) { cur.type = 'tf'; cur.answer = 1; }
      else { cur.type = 'short'; cur.answer = a; }
      return;
    }
    m = l.match(/^(?:ليه|السبب|سبب|WHY|Explain)\s*[:\uFF1A]\s*(.+)$/i);
    if (m) { cur.explain = m[1].trim(); return; }
    m = l.match(/^(?:[أ-ي]|[a-dA-D])\s*[)\-.]\s*(.+)$/);
    if (m && cur.type === 'mcq' && cur.options.length < 4) { cur.options.push(m[1].trim()); return; }
  });
  const clean = out.filter(function (q) {
    if (!q.prompt || q.prompt.length < 8) return false;
    if (q.type === 'mcq') return q.options.length >= 2;
    return true;
  }).slice(0, 10);
  if (!clean.length) return null;
  return { questions: clean };
}

function linesFallback(raw) {
  const lines = String(raw || '').split(/\r?\n/).map(function (l) {
    return l.replace(/^\s*(?:[-*\u2022]|\d+[.)])\s*/, '').trim();
  }).filter(function (l) { return l.length > 25 && l.indexOf('{') === -1 && l.indexOf('}') === -1; });
  if (!lines.length) return null;
  return { summary: lines.slice(0, 6) };
}

async function runPart(env, part, title, text) {
  const prompt = buildPrompt(part, title, text);
  let lastError = null;
  const debug = [];
  const tries = [MODELS[0], MODELS[0], MODELS[1], MODELS[0], MODELS[1]];
  for (const model of tries) {
    const started = Date.now();
    try {
      const out = await env.AI.run(model, {
        messages: [
          { role: 'system', content: JSON_PARTS[part] ? 'إنت مساعد دراسي عربي بيرد بـ JSON صحيح بس.' : 'إنت مساعد دراسي عربي بيرد بشكل منظم زي ما يتطلب منه بالظبط.' },
          { role: 'user', content: prompt }
        ],
        max_tokens: MAX_TOKENS[part] || 900,
        temperature: 0.1
      });
      const rawText = String((out && (out.response || out.result)) || '');
      let parsed = extractJson(rawText);
      if (!parsed) {
        const arr = extractArray(rawText);
        if (arr) parsed = wrapArray(part, arr);
      }
      if (!parsed && part === 'summary') parsed = parseSummaryText(rawText);
      if (!parsed && part === 'explain') parsed = parseSectionsText(rawText);
      if (!parsed && part === 'questions') parsed = parseQuestionsText(rawText);
      if (!parsed && part === 'terms') parsed = parseTermsText(rawText);
      if (!parsed) { lastError = 'bad_output: ' + rawText.slice(0, 160); debug.push(model + ' bad_output len=' + rawText.length); continue; }
      return { ok: true, part, model, ms: Date.now() - started, data: parsed };
    } catch (err) {
      lastError = String((err && err.message) || err).slice(0, 200);
      debug.push(model + ' err: ' + lastError.slice(0, 120));
    }
  }
  return { ok: false, part, error: lastError || 'failed', debug: debug };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/analyze') {
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
      if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

      let body = {};
      try { body = await request.json(); } catch (e) { return json({ error: 'bad_json' }, 400); }
      const text = String(body.text || '').slice(0, 30000).trim();
      const title = String(body.title || '').slice(0, 140);
      const part = String(body.part || 'summary');
      if (text.length < 200) return json({ error: 'text_short', message: 'النص قصير جدًا للمعالجة.' }, 400);
      if (!env.AI) return json({ error: 'ai_not_configured', message: 'خدمة الذكاء الاصطناعي مش متظبطة.' }, 503);
      if (!PARTS[part]) return json({ error: 'bad_part' }, 400);

      const out = await runPart(env, part, title, text);
      if (!out.ok) return json({ error: 'ai_failed', part, message: 'خدمة الذكاء الاصطناعي مردتش دلوقتي.', detail: out.error, debug: out.debug }, 502);
      return json({ ok: true, part: out.part, model: out.model, ms: out.ms, result: out.data });
    }
    return env.ASSETS.fetch(request);
  }
};
