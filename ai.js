/* ============================================================
   Mo3eedak — طبقة الذكاء الاصطناعي
   بتنادي دالة الموقع (/api/analyze) أربع مرات قصيرة بالتوازي:
   ملخص · شرح · مصطلحات · أسئلة. ولو فشلت بترجع للمحرك المحلي.
   ============================================================ */
(function (root) {
  'use strict';

  var API_BASE_FALLBACK = '';
  var PART_TIMEOUT = 60000;

  function apiBase() {
    if (root.AK_API_BASE) return String(root.AK_API_BASE).replace(/\/$/, '');
    var h = location.hostname;
    if (/pages\.dev$/.test(h) || /vercel\.app$/.test(h) || h === 'localhost' || h === '127.0.0.1') return '';
    return API_BASE_FALLBACK;
  }

  function callPart(part, text, title) {
    var url = apiBase() + '/api/analyze';
    var controller = root.AbortController ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, PART_TIMEOUT) : null;
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: text.slice(0, 30000), title: title || '', part: part }),
      signal: controller ? controller.signal : undefined
    }).then(function (res) {
      if (timer) clearTimeout(timer);
      if (!res.ok) throw new Error('api_' + res.status);
      return res.json();
    }).then(function (d) {
      if (!d || !d.ok || !d.result) throw new Error('no_result');
      return { part: part, data: d.result, ms: d.ms || 0, model: d.model };
    });
  }

  function merge(parts, text) {
    var out = {
      ok: true,
      source: 'ai',
      stats: { words: 0, sentences: 0, sections: 0, minutes: 1, chars: text.length },
      summary: [], sections: [], terms: [], cards: [], questions: [], meta: {}
    };
    var words = (text.match(/\S+/g) || []).length;
    out.stats.words = words;
    out.stats.minutes = Math.max(1, Math.round(words / 180));

    parts.forEach(function (p) {
      if (!p) return;
      out.meta[p.part] = { model: p.model, ms: p.ms };
      var d = p.data || {};
      if (p.part === 'summary') out.summary = (d.summary || []).filter(Boolean).map(String);
      if (p.part === 'explain') {
        out.sections = (d.sections || []).filter(function (s) { return s && s.title; }).map(function (s) {
          return { title: String(s.title), idea: String(s.idea || ''), points: (s.points || []).map(String) };
        });
      }
      if (p.part === 'terms') {
        out.terms = (d.terms || []).filter(function (t) { return t && t.term; }).slice(0, 16).map(function (t) {
          return { term: String(t.term), line: String(t.line || ''), count: 0 };
        });
        out.cards = (d.cards || []).filter(function (c) { return c && c.term; }).slice(0, 16).map(function (c) {
          return { term: String(c.term), meaning: String(c.meaning || '') };
        });
        if (!out.cards.length && out.terms.length) {
          out.cards = out.terms.map(function (t) { return { term: t.term, meaning: t.line }; });
        }
      }
      if (p.part === 'questions') {
        out.questions = (d.questions || []).filter(function (q) { return q && q.prompt; }).slice(0, 12).map(function (q) {
          var type = q.type === 'mcq' || q.type === 'tf' ? q.type : 'short';
          var item = { type: type, prompt: String(q.prompt), explain: String(q.explain || '') };
          if (type === 'mcq') {
            item.options = (q.options || []).map(String).slice(0, 4);
            item.answer = Number.isInteger(q.answer) ? q.answer : 0;
          } else if (type === 'tf') {
            item.answer = (q.answer === 1 || q.answer === '1') ? 1 : 0;
          } else {
            item.answer = String(q.answerText || q.explain || '');
          }
          return item;
        });
      }
    });

    out.stats.sections = out.sections.length;
    out.stats.sentences = out.summary.length;
    if (!out.summary.length && !out.sections.length) return null;
    return out;
  }

  function finish(results, text, parts) {
    var merged = merge(results, text);
    if (!merged) throw new Error('empty_result');
    var okCount = results.filter(Boolean).length;
    merged.partial = okCount < parts.length;
    merged.okCount = okCount;
    return merged;
  }

  function analyze(text, title) {
    var parts = ['summary', 'explain', 'terms', 'questions'];
    var jobs = parts.map(function (p) {
      return callPart(p, text, title).catch(function () { return null; });
    });
    return Promise.all(jobs).then(function (results) {
      var missing = [];
      results.forEach(function (r, i) { if (!r) missing.push(i); });
      if (!missing.length) return finish(results, text, parts);
      /* إعادة محاولة للأجزاء اللي فشلت، واحد ورا التاني عشان مفيش ضغط على الحصة */
      return missing.reduce(function (chain, idx) {
        return chain.then(function () {
          return callPart(parts[idx], text, title).then(function (r) {
            results[idx] = r;
          }).catch(function () { return null; });
        });
      }, Promise.resolve()).then(function () {
        return finish(results, text, parts);
      });
    });
  }

  root.AKAI = { analyze: analyze, apiBase: apiBase };
})(window);
