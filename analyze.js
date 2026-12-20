/* ============================================================
   معيدك AK — محرك تحليل المحاضرات (كود أصلي، بدون أي مكتبة خارجية)
   يشتغل في المتصفح (window.AKAnalyze) وفي Node (module.exports)
   ------------------------------------------------------------
   المدخل: نص محاضرة (عربي / إنجليزي / مخلوط)
   المخرج: ملخص، شرح مقسّم، مصطلحات، بطاقات، أسئلة مراجعة، إحصاء
   ============================================================ */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.AKAnalyze = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* ---------- قوائم كلمات وقف ---------- */
  var AR_STOP = ('في من على إلى عن مع هذا هذه ذلك تلك التي الذي الذين اللاتي هو هي هم هن انا أنا انت أنت انتم أنتم نحن كان كانت يكون تكون كانوا صار صارت لم لن لا ما ماذا كيف متى اين أين كل بعض غير بين عند لدى حتى إذا اذا لكن لكنه بل قد لقد ثم أو او و ف ب ل ك يا اي أي نعم لا كده كدا دي ده دا اللي اللي هو فيه فيها منه منها عليه عليها اليه إليه به بها له لها انه أنه أنها انها كما مثل أيضا أيضاً جدا جدًا فقط هناك هنا الان الآن بعد قبل فوق تحت خلال ضمن حول ضد نحو دون سوف اى إى ولا ولم ولن وإن وأن وإذا حتى اذ إذ أيّ أى شئ شيء الأشياء حاجات حاجة ممكن لازم عشان علشان يعني بي با بتبقى بيبقى فيه. .').split(/\s+/).filter(Boolean);
  var EN_STOP = ('the a an and or but if then than that this these those of in on at to for from with without by as is are was were be been being it its it\'s they them their there here we you i he she his her our your not no do does did done can could should would may might must will shall have has had having about into over under between during before after above below up down out off again more most other some such only own same so too very just also each few both any all more most not now').split(/\s+/).filter(Boolean);

  var EXTRA_STOP = ('إننا اننا انه انها كمان برضه برضو يعني يعنى تاني تانى كده كدا يبقي يبقى تكون بتكون لازم ممكن عايز عايزه فيه فيها منها فيه اللي اللي عشان علشان علشان بقي بقى دلوقتي دلوقتى').split(/\s+/).filter(Boolean);
  var STOP = {};
  function stopKey(w) {
    return String(w).toLowerCase()
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  }
  AR_STOP.concat(EXTRA_STOP).forEach(function (w) { STOP[stopKey(w)] = 1; });
  EN_STOP.forEach(function (w) { STOP[w.toLowerCase()] = 1; });

  /* ---------- أدوات نصية ---------- */
  function stripDiacritics(s) {
    return s.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '');
  }
  function normalize(s) {
    return stripDiacritics(String(s))
      .replace(/\u0640/g, '')            // تطويل
      .replace(/[إأآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
      .replace(/[\u200c-\u200f\u202a-\u202e]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function cleanLine(s) {
    return String(s).replace(/\s+/g, ' ').trim();
  }
  function isArabic(s) { return /[\u0600-\u06FF]/.test(s); }
  function words(s) {
    return normalize(s).toLowerCase().replace(/[^\p{L}\p{N}\s\-]/gu, ' ').split(/\s+/).filter(Boolean);
  }
  function contentWords(s) {
    return words(s).filter(function (w) { return w.length > 2 && !STOP[w] && !STOP[stopKey(w)] && !/^\d+$/.test(w); });
  }
  function hashSeed(s) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function rng(seed) {
    var x = seed >>> 0 || 1;
    return function () { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  }
  function shuffle(arr, rand) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  /* ---------- تنظيف النص المستخرج من PDF ---------- */
  function prepare(rawText) {
    var raw = String(rawText || '').replace(/\r\n?/g, '\n');
    var lines = raw.split('\n').map(cleanLine);
    // شيل السطور المكررة كتير (هيدر/فوتر/أرقام صفحات)
    var freq = {};
    lines.forEach(function (l) { if (l) freq[l] = (freq[l] || 0) + 1; });
    lines = lines.filter(function (l) {
      if (!l) return false;
      if (/^[\d\s\-\u2013\u2014.]+$/.test(l)) return false;      // سطر أرقام فقط
      if (/^page\s*\d+(\s*\/\s*\d+)?$/i.test(l)) return false;
      if (/^صفحة\s*\d+/.test(l)) return false;
      if (l.length < 4) return false;
      if (freq[l] >= 3 && l.length < 90) return false;            // تكرار = هيدر
      return true;
    });
    return lines;
  }

  function splitSentences(lines) {
    var out = [];
    lines.forEach(function (line) {
      var parts = line.split(/(?<=[.!?؟…])\s+|(?<=[.!?؟…])(?=[A-Za-z\u0600-\u06FF])/);
      parts.forEach(function (p) {
        var s = cleanLine(p);
        if (!s) return;
        var w = words(s).length;
        if (w < 4) return;
        out.push(s);
      });
    });
    return out;
  }

  function detectSections(lines) {
    var sections = [];
    var current = { title: '', lines: [] };
    lines.forEach(function (line, i) {
      var w = words(line).length;
      var endsPunct = /[.!?؟…:]$/.test(line);
      var looksHeading =
        (w <= 9 && line.length <= 70 && (!endsPunct || /:$/.test(line))) ||
        /^(ال)?(فصل|باب|محاضرة|وحدة|الفصل|الباب|المحاضرة|الوحدة)\b/.test(line) ||
        /^\d+[\.\)\-]\s+\S/.test(line) ||
        (/^[A-Z0-9\s\-&,()\/]{6,60}$/.test(line) && /[A-Z]/.test(line) && w <= 8);
      if (looksHeading && w > 0) {
        if (current.lines.length) sections.push(current);
        current = { title: line.replace(/[:：]$/, ''), lines: [] };
      } else {
        current.lines.push(line);
      }
    });
    if (current.lines.length) sections.push(current);
    // لو مفيش عناوين، نقسم لأجزاء متساوية
    if (sections.length <= 1) {
      var all = sections.length ? sections[0].lines : [];
      var chunk = Math.max(6, Math.ceil(all.length / 4));
      sections = [];
      for (var i = 0; i < all.length; i += chunk) {
        sections.push({ title: 'الجزء ' + (sections.length + 1), lines: all.slice(i, i + chunk) });
      }
    }
    return sections.filter(function (s) { return s.lines.length > 0; });
  }

  /* ---------- ترشيح المصطلحات ---------- */
  function surfaceTokens(text) {
    return String(text).replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .split(/[^\p{L}\p{N}\-]+/u).filter(Boolean);
  }

  function extractTerms(text, sentences) {
    var sents = sentences || splitSentences(prepare(text));
    var N = Math.max(1, sents.length);
    var df = {};
    sents.forEach(function (s) {
      var seen = {};
      words(s).forEach(function (w) { if (!seen[w]) { seen[w] = 1; df[w] = (df[w] || 0) + 1; } });
    });
    function tooCommon(tok) {
      var n = normalize(tok).toLowerCase();
      return (df[n] || 0) / N > 0.45;
    }

    var counts = {};
    function add(surface, idx, latin) {
      var key = normalize(surface).toLowerCase();
      if (!key || STOP[key] || STOP[stopKey(surface)]) return;
      if (!counts[key]) counts[key] = { surface: surface, count: 0, first: idx, latin: !!latin, words: surface.split(/\s+/).length };
      counts[key].count++;
      if (latin) counts[key].latin = true;
      if (idx < counts[key].first) counts[key].first = idx;
    }

    var enRe = /\b[A-Za-z][A-Za-z0-9\-]{2,}(?:\s+[A-Za-z][A-Za-z0-9\-]{2,}){0,2}\b/g;
    var m, order = 0;
    while ((m = enRe.exec(text))) {
      var phrase = cleanLine(m[0]);
      var pw = phrase.split(/\s+/);
      if (pw.every(function (x) { return STOP[stopKey(x)]; })) continue;
      if (pw.length === 1 && STOP[stopKey(phrase)]) continue;
      add(phrase, order++, true);
    }

    var toks = surfaceTokens(text);
    toks.forEach(function (t, idx) {
      if (t.length < 4 || /^\d+$/.test(t)) return;
      if (STOP[stopKey(t)]) return;
      if (tooCommon(t)) return;
      add(t, idx + 1000, false);
    });

    for (var i = 0; i < toks.length - 1; i++) {
      var a = toks[i], b = toks[i + 1];
      var na = stopKey(a), nb = stopKey(b);
      if (a.length < 3 || b.length < 3 || STOP[na] || STOP[nb]) continue;
      if (tooCommon(a) && tooCommon(b)) continue;
      add(a + ' ' + b, i + 2000, false);
    }

    var list = Object.keys(counts).map(function (k) {
      var c = counts[k];
      var wc = c.words;
      var score = c.count * (1 + 0.9 * (wc - 1)) * (c.latin ? 1.35 : 1) * (c.surface.length > 5 ? 1.1 : 1);
      return { term: c.surface, key: k, count: c.count, score: score, first: c.first, words: wc, latin: c.latin };
    }).filter(function (t) { return t.count >= 2 && t.term.length >= 4; });

    list.sort(function (x, y) { return y.score - x.score || y.term.length - x.term.length; });

    var kept = [];
    list.forEach(function (cand) {
      var covered = kept.some(function (k) {
        return k.key === cand.key || k.key.indexOf(cand.key) !== -1 || cand.key.indexOf(k.key) !== -1;
      });
      if (!covered) kept.push(cand);
    });
    return kept.slice(0, 40);
  }

  function normEq(a) { return normalize(a).toLowerCase(); }

  function findSentenceWith(sentences, term) {
    var t = normEq(term);
    for (var i = 0; i < sentences.length; i++) {
      if (normEq(sentences[i]).indexOf(t) !== -1) return sentences[i];
    }
    return '';
  }

  function termRegex(term) {
    var esc = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
    try { return new RegExp('(?<![\\p{L}\\p{N}])' + esc + '(?![\\p{L}\\p{N}])', 'iu'); }
    catch (e) { return new RegExp(esc, 'i'); }
  }

  /* ---------- التلخيص الاستخلاصي ---------- */
  function scoreSentences(sentences) {
    var df = {};
    sentences.forEach(function (s) {
      var seen = {};
      contentWords(s).forEach(function (w) { if (!seen[w]) { seen[w] = 1; df[w] = (df[w] || 0) + 1; } });
    });
    var N = Math.max(1, sentences.length);
    return sentences.map(function (s, idx) {
      var cw = contentWords(s);
      if (!cw.length) return { idx: idx, sentence: s, score: 0 };
      var uniq = {};
      var tf = 0;
      cw.forEach(function (w) {
        if (uniq[w]) return;
        uniq[w] = 1;
        var idf = Math.log(1 + N / (1 + (df[w] || 1)));
        tf += idf;
      });
      var len = cw.length;
      var lenPenalty = len < 7 ? 0.75 : (len > 45 ? 0.6 : 1);
      var posBonus = idx < 3 ? 1.15 : (idx > sentences.length - 3 ? 1.05 : 1);
      var numBonus = /\d/.test(s) ? 1.06 : 1;                       // الجمل اللي فيها أرقام/تعريفات
      var defBonus = /(هو|هي|يعني|تعريف|بيُعرف|يُعرف|is defined|refers to|means)/i.test(s) ? 1.12 : 1;
      return { idx: idx, sentence: s, score: (tf / Math.sqrt(len)) * lenPenalty * posBonus * numBonus * defBonus };
    });
  }

  function summarize(sentences, ratio) {
    if (!sentences.length) return [];
    var scored = scoreSentences(sentences);
    var target = Math.max(4, Math.min(14, Math.round(sentences.length * (ratio || 0.22))));
    var picked = scored.slice().sort(function (a, b) { return b.score - a.score; }).slice(0, target);
    picked.sort(function (a, b) { return a.idx - b.idx; });
    return picked.map(function (p) { return p.sentence; });
  }

  /* ---------- الشرح ---------- */
  function buildExplanation(sections, sentences) {
    var out = [];
    sections.forEach(function (sec) {
      var secSentences = splitSentences(sec.lines);
      if (!secSentences.length) return;
      var scored = scoreSentences(secSentences).sort(function (a, b) { return b.score - a.score; });
      var points = scored.slice(0, Math.min(4, Math.max(2, Math.ceil(secSentences.length * 0.25))))
        .sort(function (a, b) { return a.idx - b.idx; })
        .map(function (p) { return p.sentence; });
      var idea = scored.length ? scored[0].sentence : '';
      out.push({ title: sec.title || 'بدون عنوان', idea: idea, points: points, count: secSentences.length });
    });
    return out;
  }

  /* ---------- بطاقات المصطلحات ---------- */
  function buildCards(terms, sentences) {
    var cards = [];
    terms.forEach(function (t) {
      var s = findSentenceWith(sentences, t.term);
      if (!s) return;
      if (words(s).length < 6) {
        var better = sentences.filter(function (x) { return normEq(x).indexOf(normEq(t.term)) !== -1 && words(x).length >= 6; })[0];
        if (better) s = better;
      }
      cards.push({ term: t.term, meaning: s.length > 240 ? s.slice(0, 237) + '…' : s, count: t.count });
    });
    return cards.slice(0, 18);
  }

  /* ---------- أسئلة المراجعة ---------- */
  function buildQuestions(sentences, terms, seed) {
    var rand = rng(seed || 12345);
    var pool = terms.map(function (t) { return t.term; }).filter(function (t) { return t.length >= 4; });
    // نفضّل المصطلحات المركبة/اللاتينية في الأسئلة
    var qTerms = terms.slice().sort(function (a, b) {
      var wa = (a.words > 1 ? 2 : 0) + (a.latin ? 1 : 0);
      var wb = (b.words > 1 ? 2 : 0) + (b.latin ? 1 : 0);
      return wb - wa || b.score - a.score;
    });
    var qs = [];
    var usedSentences = {};
    var usedAnswers = {};

    // 1) اختيار من متعدد بنمط «املأ الفراغ»
    var candidates = sentences.filter(function (s) {
      var w = words(s).length;
      return w >= 9 && w <= 34;
    });
    var scored = scoreSentences(candidates).sort(function (a, b) { return b.score - a.score; });

    for (var i = 0; i < scored.length && qs.length < 7; i++) {
      var s = scored[i].sentence;
      if (usedSentences[s]) continue;
      var term = null;
      for (var t = 0; t < qTerms.length; t++) {
        if (termRegex(qTerms[t].term).test(s)) { term = qTerms[t].term; break; }
      }
      if (!term) continue;
      if (usedAnswers[normEq(term)]) continue;
      var distractors = pool.filter(function (p) {
        return p.toLowerCase() !== term.toLowerCase() && p[0] !== term[0] && Math.abs(p.length - term.length) < 14;
      });
      if (distractors.length < 3) continue;
      var picked = shuffle(distractors, rand).slice(0, 3);
      var options = shuffle([term].concat(picked), rand);
      var blanked = s.replace(termRegex(term), '______');
      qs.push({
        type: 'mcq',
        prompt: 'املأ الفراغ: ' + blanked,
        options: options,
        answer: options.indexOf(term),
        explain: 'الجواب من المحاضرة نفسها: ' + s
      });
      usedSentences[s] = 1;
      usedAnswers[normEq(term)] = 1;
    }

    // 2) صح / خطأ
    var tfPool = scored.filter(function (x) { return !usedSentences[x.sentence]; }).slice(0, 6);
    tfPool.forEach(function (x, k) {
      var s = x.sentence;
      if (k % 2 === 0) {
        qs.push({ type: 'tf', prompt: s, answer: 0, explain: 'الجملة موجودة في المحاضرة بنفس الصياغة.' });
      } else {
        var termsIn = terms.filter(function (tt) { return (tt.words > 1 || tt.latin) && termRegex(tt.term).test(s); });
        if (!termsIn.length) { qs.push({ type: 'tf', prompt: s, answer: 0, explain: 'الجملة موجودة في المحاضرة بنفس الصياغة.' }); return; }
        var original = termsIn[0].term;
        var swap = pool.filter(function (p) { return p.toLowerCase() !== original.toLowerCase(); });
        if (!swap.length) return;
        var replacement = shuffle(swap, rand)[0];
        var changed = s.replace(termRegex(original), replacement);
        qs.push({
          type: 'tf',
          prompt: changed,
          answer: 1,
          explain: 'غلط: المحاضرة بتقول «' + original + '» مش «' + replacement + '». الجملة الأصلية: ' + s
        });
      }
    });

    // 3) أسئلة مقالية قصيرة
    var shortPool = terms.slice(0, 10);
    for (var q = 0; q < shortPool.length && qs.length < 12; q++) {
      var tt = shortPool[q];
      var def = findSentenceWith(sentences, tt.term);
      if (!def) continue;
      qs.push({
        type: 'short',
        prompt: 'اشرح في سطرين: ' + tt.term,
        answer: def,
        explain: 'المحاضرة بتقول: ' + def
      });
    }

    return qs;
  }

  /* ---------- الواجهة الرئيسية ---------- */
  function run(rawText, opts) {
    opts = opts || {};
    var lines = prepare(rawText);
    var text = lines.join('\n');
    var sentences = splitSentences(lines);
    var terms = extractTerms(text, sentences);
    var sections = detectSections(lines);
    var seed = hashSeed(text.slice(0, 4000));

    var totalWords = words(text).length;
    var readingMinutes = Math.max(1, Math.round(totalWords / 180));

    var result = {
      ok: totalWords >= 60,
      stats: {
        words: totalWords,
        sentences: sentences.length,
        sections: sections.length,
        minutes: readingMinutes,
        chars: text.length
      },
      summary: summarize(sentences, opts.ratio),
      sections: buildExplanation(sections, sentences),
      terms: terms.slice(0, 18).map(function (t) {
        return { term: t.term, count: t.count, line: findSentenceWith(sentences, t.term) };
      }),
      cards: buildCards(terms, sentences),
      questions: buildQuestions(sentences, terms, seed),
      keySentences: scoreSentences(sentences).sort(function (a, b) { return b.score - a.score; }).slice(0, 3).map(function (p) { return p.sentence; })
    };
    return result;
  }

  return {
    run: run,
    normalize: normalize,
    prepare: prepare,
    splitSentences: splitSentences,
    extractTerms: extractTerms,
    summarize: summarize,
    detectSections: detectSections,
    hashSeed: hashSeed
  };
});
