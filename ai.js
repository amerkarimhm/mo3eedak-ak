/* ============================================================
   معيدك AK — طبقة الذكاء الاصطناعي
   بتنادي دالة سيرفرلس (/api/analyze) اللي بتكلم Gemini،
   ولو مش متاحة بترجع للمحرك المحلي في analyze.js
   ============================================================ */
(function (root) {
  'use strict';

  // على فيرسل نفس الأصل. على جيت هاب بنحتاج عنوان مشروع فيرسل.
  var VERCEL_BASE = 'https://mo3eedak-ak.vercel.app';

  function apiBase() {
    if (root.AK_API_BASE) return String(root.AK_API_BASE).replace(/\/$/, '');
    var h = location.hostname;
    if (/vercel\.app$/.test(h) || h === 'localhost' || h === '127.0.0.1') return '';
    return VERCEL_BASE;
  }

  function normalize(ai, text) {
    var out = {
      ok: true,
      source: 'ai',
      stats: { words: 0, sentences: 0, sections: 0, minutes: 1, chars: text.length },
      summary: [],
      sections: [],
      terms: [],
      cards: [],
      questions: []
    };
    var words = (text.match(/\S+/g) || []).length;
    out.stats.words = words;
    out.stats.minutes = Math.max(1, Math.round(words / 180));

    out.summary = (ai.summary || []).filter(Boolean).map(String);
    out.sections = (ai.sections || []).filter(function (s) { return s && s.title; }).map(function (s) {
      return { title: String(s.title), idea: String(s.idea || ''), points: (s.points || []).map(String) };
    });
    out.stats.sections = out.sections.length;
    out.stats.sentences = out.summary.length;

    out.terms = (ai.terms || []).filter(function (t) { return t && t.term; }).map(function (t) {
      return { term: String(t.term), line: String(t.line || ''), count: 0 };
    });
    out.cards = (ai.cards || []).filter(function (c) { return c && c.term; }).map(function (c) {
      return { term: String(c.term), meaning: String(c.meaning || '') };
    });
    out.questions = (ai.questions || []).filter(function (q) { return q && q.prompt; }).map(function (q) {
      var type = q.type === 'mcq' || q.type === 'tf' ? q.type : 'short';
      var item = { type: type, prompt: String(q.prompt), explain: String(q.explain || '') };
      if (type === 'mcq') {
        item.options = (q.options || []).map(String).slice(0, 4);
        item.answer = Number.isInteger(q.answer) ? q.answer : 0;
      } else if (type === 'tf') {
        item.answer = q.answer === 1 || q.answer === '1' ? 1 : 0;
      } else {
        item.answer = String(q.answerText || q.explain || '');
      }
      return item;
    });

    if (!out.summary.length && !out.sections.length) return null;
    return out;
  }

  function analyze(text, title) {
    var base = apiBase();
    var url = base + '/api/analyze';
    var controller = root.AbortController ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, 60000) : null;

    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: text.slice(0, 40000), title: title || '' }),
      signal: controller ? controller.signal : undefined
    }).then(function (res) {
      if (timer) clearTimeout(timer);
      if (!res.ok) throw new Error('api_' + res.status);
      return res.json();
    }).then(function (data) {
      if (!data || !data.result) throw new Error('no_result');
      var normalized = normalize(data.result, text);
      if (!normalized) throw new Error('empty_result');
      return normalized;
    });
  }

  root.AKAI = { analyze: analyze, apiBase: apiBase };
})(window);
