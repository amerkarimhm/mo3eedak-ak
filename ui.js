/* ============================================================
   معيدك AK — واجهة الاستخدام (كل الصفحات)
   ============================================================ */
(function () {
  'use strict';
  var AK = window.AK;
  var AN = window.AKAnalyze;

  function $(sel, rootEl) { return (rootEl || document).querySelector(sel); }
  function $$(sel, rootEl) { return Array.prototype.slice.call((rootEl || document).querySelectorAll(sel)); }
  function esc(s) { return AK.esc(s); }

  /* ---------- تنبيهات ---------- */
  var toastTimer = null;
  function toast(message, kind) {
    var el = $('#toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.appendChild(el); }
    el.className = 'toast show ' + (kind || 'info');
    el.textContent = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'toast ' + (kind || 'info'); }, 4200);
  }
  function fieldError(input, message) {
    var box = input.closest('.field');
    if (!box) return;
    var old = $('.field-error', box);
    if (old) old.remove();
    input.setAttribute('aria-invalid', 'true');
    var p = document.createElement('p');
    p.className = 'field-error';
    p.textContent = message;
    box.appendChild(p);
  }
  function clearErrors(form) {
    $$('.field-error', form).forEach(function (e) { e.remove(); });
    $$('[aria-invalid]', form).forEach(function (e) { e.removeAttribute('aria-invalid'); });
  }
  function formMsg(form, message, kind) {
    var box = $('.form-msg', form);
    if (!box) return;
    box.className = 'form-msg show ' + (kind || 'error');
    box.textContent = message;
  }
  function clearFormMsg(form) {
    var box = $('.form-msg', form);
    if (box) { box.className = 'form-msg'; box.textContent = ''; }
  }

  /* ---------- الهيدر ---------- */
  function mountHeader() {
    var host = $('#site-header');
    if (!host) return;
    var user = AK.currentUser();
    var page = document.body.getAttribute('data-page');
    var link = function (href, label, key) {
      return '<a href="' + href + '"' + (page === key ? ' class="active" aria-current="page"' : '') + '>' + label + '</a>';
    };
    host.innerHTML =
      '<div class="wrap header-inner">' +
        '<a class="brand" href="' + (user ? 'app.html' : 'login.html') + '">' +
          '<span class="brand-mark" aria-hidden="true">AK</span>' +
          '<span class="brand-text"><strong>Mo3eedak</strong><small>Amer Karim</small></span>' +
        '</a>' +
        '<nav class="main-nav" aria-label="التنقل">' +
          (user
            ? link('app.html', 'الرئيسية', 'app') + link('library.html', 'المكتبة', 'library') + link('account.html', 'حسابي', 'account')
            : '') +
          link('docs.html', 'التوثيق', 'docs') +
        '</nav>' +
        '<div class="header-user">' +
          (user
            ? '<span class="user-chip" title="' + esc(user.email) + '">' + esc(user.name.split(' ')[0]) + '</span>' +
              '<button class="btn btn-ghost btn-sm" id="logout-btn" type="button">خروج</button>'
            : '<a class="btn btn-ghost btn-sm" href="login.html">دخول</a><a class="btn btn-primary btn-sm" href="register.html">حساب جديد</a>') +
        '</div>' +
      '</div>';
    var out = $('#logout-btn');
    if (out) out.addEventListener('click', function () {
      AK.logout();
      location.href = 'login.html';
    });
  }

  function requireAuth() {
    var u = AK.currentUser();
    if (!u) {
      location.replace('login.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search));
      return null;
    }
    return u;
  }

  /* ---------- عرض المحاضرة ---------- */
  function mdFor(lec) {
    var r = lec.result;
    var out = [];
    out.push('# ' + lec.title);
    out.push('');
    out.push('- المادة: ' + (lec.course || '—'));
    out.push('- الكلية: ' + (lec.college || '—'));
    out.push('- التاريخ: ' + AK.arDate(lec.createdAt));
    out.push('- عدد الكلمات: ' + AK.num(r.stats.words) + ' · زمن القراءة: ' + r.stats.minutes + ' دقيقة');
    out.push('');
    out.push('## الملخص');
    r.summary.forEach(function (s) { out.push('- ' + s); });
    out.push('');
    out.push('## الشرح');
    r.sections.forEach(function (sec) {
      out.push('### ' + sec.title);
      sec.points.forEach(function (p) { out.push('- ' + p); });
      out.push('');
    });
    out.push('## المصطلحات');
    r.terms.forEach(function (t) { out.push('- **' + t.term + '** — ' + (t.line || '')); });
    out.push('');
    out.push('## أسئلة المراجعة');
    r.questions.forEach(function (q, i) {
      out.push((i + 1) + '. ' + q.prompt);
      if (q.type === 'mcq') {
        out.push('   - ' + q.options.join(' / '));
        out.push('   - **الجواب:** ' + q.options[q.answer]);
      } else if (q.type === 'tf') {
        out.push('   - **الجواب:** ' + (q.answer ? 'خطأ' : 'صح'));
      } else {
        out.push('   - **الجواب:** ' + q.answer);
      }
      out.push('   - ' + q.explain);
      out.push('');
    });
    out.push('---');
    out.push('اتعمل بـ **معيدك AK** — ' + AK.SITE.owner);
    return out.join('\n');
  }

  function download(filename, text, mime) {
    var blob = new Blob([text], { type: (mime || 'text/plain') + ';charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  function renderLecture(lec, opts) {
    opts = opts || {};
    var r = lec.result;
    var host = $('#lecture-body');
    var tabs = [
      { id: 'summary', label: 'الملخص' },
      { id: 'explain', label: 'الشرح' },
      { id: 'terms', label: 'المصطلحات' },
      { id: 'cards', label: 'بطاقات' },
      { id: 'questions', label: 'أسئلة (' + r.questions.length + ')' },
      { id: 'source', label: 'النص الأصلي' }
    ];

    var html = '';
    html += '<div class="lec-head">' +
      '<div><h1>' + esc(lec.title) + '</h1>' +
      '<p class="lec-meta">' + esc(lec.course || 'بدون مادة') + ' · ' + esc(lec.college || '') + ' · ' + AK.arDate(lec.createdAt) +
      ' · ' + AK.num(r.stats.words) + ' كلمة · قراءة ' + r.stats.minutes + ' دقيقة · ' +
      (r.source === 'ai' ? '<span class="engine-badge">شرح بالذكاء الاصطناعي</span>' : '<span class="engine-badge local">تحليل محلي</span>') + '</p></div>' +
      '<div class="lec-actions">' +
        '<button class="btn btn-ghost btn-sm" id="copy-md" type="button">نسخ الملخص</button>' +
        '<button class="btn btn-ghost btn-sm" id="download-md" type="button">تنزيل .md</button>' +
        (opts.owner
          ? '<button class="btn btn-ghost btn-sm" id="share-lecture" type="button">' + (lec.shared ? 'إلغاء المشاركة' : 'شارك مع الكلية') + '</button>' +
            '<button class="btn btn-ghost btn-sm danger" id="delete-lecture" type="button">حذف</button>'
          : (opts.badge === false ? '' : '<span class="badge">من مكتبة الكلية</span>')) +
      '</div></div>';

    html += '<div class="tabs" role="tablist">' + tabs.map(function (t, i) {
      return '<button class="tab' + (i === 0 ? ' active' : '') + '" role="tab" data-tab="' + t.id + '" type="button">' + t.label + '</button>';
    }).join('') + '</div>';

    /* ملخص */
    html += '<section class="tab-panel active" data-panel="summary">';
    html += '<ul class="points">' + r.summary.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>';
    html += '<p class="hint">' + (r.source === 'ai'
      ? 'الملخص من الذكاء الاصطناعي: بيعيد صياغة أهم أفكار المحاضرة من النص نفسه، من غير ما يضيف معلومة مش موجودة.'
      : 'الملخص استخلاصي: بيختار أهم جمل المحاضرة بنفس صياغتها، من غير ما يضيف معلومة مش موجودة.') + '</p>';
    html += '</section>';

    /* شرح */
    html += '<section class="tab-panel" data-panel="explain">';
    r.sections.forEach(function (sec) {
      html += '<article class="section-card"><h3>' + esc(sec.title) + '</h3>';
      if (sec.idea) html += '<p class="idea">' + esc(sec.idea) + '</p>';
      html += '<ul class="points">' + sec.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul></article>';
    });
    html += '</section>';

    /* مصطلحات */
    html += '<section class="tab-panel" data-panel="terms"><div class="term-list">';
    r.terms.forEach(function (t) {
      html += '<div class="term-row"><div class="term-name">' + esc(t.term) + '<span class="count">×' + t.count + '</span></div>' +
        '<div class="term-line">' + esc(t.line || '') + '</div></div>';
    });
    html += '</div></section>';

    /* بطاقات */
    html += '<section class="tab-panel" data-panel="cards"><div class="cards-grid">';
    r.cards.forEach(function (c) {
      html += '<button class="flashcard" type="button"><span class="fc-term">' + esc(c.term) + '</span>' +
        '<span class="fc-meaning">' + esc(c.meaning) + '</span></button>';
    });
    html += '</div><p class="hint">دوس على أي بطاقة تشوف معناها من المحاضرة.</p></section>';

    /* أسئلة */
    html += '<section class="tab-panel" data-panel="questions"><div class="q-list">';
    r.questions.forEach(function (q, qi) {
      html += '<article class="q-card" data-q="' + qi + '">';
      html += '<p class="q-prompt"><span class="q-num">' + (qi + 1) + '</span>' + esc(q.prompt) + '</p>';
      if (q.type === 'mcq') {
        html += '<div class="q-options">' + q.options.map(function (o, oi) {
          return '<button class="q-option" type="button" data-opt="' + oi + '">' + esc(o) + '</button>';
        }).join('') + '</div>';
      } else if (q.type === 'tf') {
        html += '<div class="q-options"><button class="q-option" type="button" data-tf="0">صح</button><button class="q-option" type="button" data-tf="1">خطأ</button></div>';
      } else {
        html += '<button class="btn btn-ghost btn-sm q-reveal" type="button">إظهار الإجابة</button>';
      }
      html += '<p class="q-explain" hidden></p>';
      html += '</article>';
    });
    html += '</div></section>';

    /* النص */
    html += '<section class="tab-panel" data-panel="source"><pre class="source-text">' + esc(lec.text || '') + '</pre></section>';

    host.innerHTML = html;

    /* أحداث التابات */
    $$('.tab', host).forEach(function (tab) {
      tab.addEventListener('click', function () {
        $$('.tab', host).forEach(function (t) { t.classList.remove('active'); });
        $$('.tab-panel', host).forEach(function (p) { p.classList.remove('active'); });
        tab.classList.add('active');
        var panel = $('[data-panel="' + tab.getAttribute('data-tab') + '"]', host);
        if (panel) panel.classList.add('active');
      });
    });

    /* تبويب مطلوب من اللينك */
    var wantTab = opts.tab || AK.qs('tab');
    if (wantTab) {
      var wanted = $('.tab[data-tab="' + wantTab + '"]', host);
      if (wanted) wanted.click();
    }

    /* بطاقات */
    $$('.flashcard', host).forEach(function (card) {
      card.addEventListener('click', function () { card.classList.toggle('flipped'); });
    });

    /* أسئلة */
    $$('.q-card', host).forEach(function (card) {
      var qi = Number(card.getAttribute('data-q'));
      var q = r.questions[qi];
      var explain = $('.q-explain', card);
      var showExplain = function (text, ok) {
        explain.hidden = false;
        explain.className = 'q-explain ' + (ok ? 'ok' : 'no');
        explain.textContent = text;
      };
      $$('.q-option', card).forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (card.classList.contains('answered')) return;
          card.classList.add('answered');
          var correct;
          if (q.type === 'mcq') correct = Number(btn.getAttribute('data-opt')) === q.answer;
          else correct = Number(btn.getAttribute('data-tf')) === q.answer;
          btn.classList.add(correct ? 'correct' : 'wrong');
          if (q.type === 'mcq') {
            $$('.q-option', card).forEach(function (b) {
              if (Number(b.getAttribute('data-opt')) === q.answer) b.classList.add('correct');
            });
          } else {
            $$('.q-option', card).forEach(function (b) {
              if (Number(b.getAttribute('data-tf')) === q.answer) b.classList.add('correct');
            });
          }
          showExplain((correct ? 'صح. ' : 'الإجابة الصح: ' + (q.type === 'mcq' ? q.options[q.answer] : (q.answer ? 'خطأ' : 'صح')) + '. ') + q.explain, correct);
        });
      });
      var reveal = $('.q-reveal', card);
      if (reveal) reveal.addEventListener('click', function () {
        showExplain('الإجابة: ' + q.answer + ' — ' + q.explain, true);
      });
    });

    /* أدوات */
    var copyBtn = $('#copy-md', host);
    if (copyBtn) copyBtn.addEventListener('click', function () {
      var text = mdFor(lec);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { toast('الملخص اتنسخ.', 'ok'); })
          .catch(function () { download(safeName(lec.title) + '.md', text, 'text/markdown'); });
      } else download(safeName(lec.title) + '.md', text, 'text/markdown');
    });
    var dlBtn = $('#download-md', host);
    if (dlBtn) dlBtn.addEventListener('click', function () { download(safeName(lec.title) + '.md', mdFor(lec), 'text/markdown'); });

    var shareBtn = $('#share-lecture', host);
    if (shareBtn) shareBtn.addEventListener('click', function () {
      AK.setShared(lec.id, !lec.shared);
      toast(lec.shared ? 'المحاضرة اتشالت من مكتبة الكلية.' : 'المحاضرة بقت في مكتبة الكلية.', 'ok');
      location.reload();
    });
    var delBtn = $('#delete-lecture', host);
    if (delBtn) delBtn.addEventListener('click', function () {
      if (!confirm('متأكد إنك عايز تحذف المحاضرة دي؟ مفيش رجوع.')) return;
      AK.deleteLecture(lec.id);
      toast('المحاضرة اتحذفت.', 'ok');
      location.href = 'app.html';
    });
  }

  function safeName(s) {
    return String(s || 'lecture').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 60).trim() || 'lecture';
  }

  /* ---------- صفحة الدخول ---------- */
  function initLogin() {
    var user = AK.currentUser();
    if (user) { location.replace('app.html'); return; }
    var form = $('#login-form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearErrors(form); clearFormMsg(form);
      var email = $('#email', form);
      var pass = $('#password', form);
      if (!AK.validEmail(email.value)) { fieldError(email, AK.ERR.email_bad); return; }
      if (!pass.value) { fieldError(pass, 'اكتب الباسورد.'); return; }
      var btn = $('button[type="submit"]', form);
      btn.disabled = true; btn.textContent = 'بيدخل…';
      AK.login(email.value, pass.value).then(function () {
        var next = AK.qs('next');
        location.href = next && /^[a-z0-9\-\.]+\.html/i.test(next) ? next : 'app.html';
      }).catch(function (err) {
        btn.disabled = false; btn.textContent = 'دخول';
        formMsg(form, err.message || AK.ERR.generic, 'error');
      });
    });
  }

  /* ---------- صفحة التسجيل ---------- */
  function initRegister() {
    if (AK.currentUser()) { location.replace('app.html'); return; }
    var form = $('#register-form');
    var uniSel = $('#uni', form);
    var colSel = $('#college', form);
    var coursesBox = $('#courses', form);
    var chosen = [];

    AK.UNIVERSITIES.forEach(function (u) {
      var o = document.createElement('option'); o.value = u; o.textContent = u; uniSel.appendChild(o);
    });
    Object.keys(AK.COLLEGES).forEach(function (c) {
      var o = document.createElement('option'); o.value = c; o.textContent = c; colSel.appendChild(o);
    });
    var yearSel = $('#year', form);
    AK.YEARS.forEach(function (y) {
      var o = document.createElement('option'); o.value = y; o.textContent = y; yearSel.appendChild(o);
    });

    /* ---------- خطوات التسجيل ---------- */
    var steps = $$('.step', form);
    var titles = ['الخطوة 1 من 3 · بياناتك', 'الخطوة 2 من 3 · جامعتك', 'الخطوة 3 من 3 · دراستك وموادك'];
    var nexts = ['بعدها: جامعتك', 'بعدها: دراستك وموادك', 'آخر خطوة'];

    function showStep(n) {
      steps.forEach(function (sec) { sec.hidden = Number(sec.getAttribute('data-step')) !== n; });
      $$('.steps-bar span', form).forEach(function (b, i) { b.classList.toggle('on', i < n); });
      var t = $('#step-title'), nx = $('#step-next');
      if (t) t.textContent = titles[n - 1];
      if (nx) nx.textContent = nexts[n - 1];
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
    }

    function checkStep(n) {
      clearErrors(form);
      if (n === 1) {
        var nameEl = $('#name', form), emailEl = $('#email', form), passEl = $('#password', form);
        if (nameEl.value.trim().length < 3) { fieldError(nameEl, 'اكتب اسمك بالكامل.'); nameEl.focus(); return false; }
        if (!AK.validEmail(emailEl.value.trim())) { fieldError(emailEl, 'الإيميل مش صح.'); emailEl.focus(); return false; }
        if (passEl.value.length < AK.LIMITS.passMin) { fieldError(passEl, 'الباسورد لازم ' + AK.LIMITS.passMin + ' حروف على الأقل.'); passEl.focus(); return false; }
        return true;
      }
      if (n === 2) {
        if (!uniSel.value) { toast('اختار جامعتك الأول.', 'error'); return false; }
        if (!colSel.value) { toast('اختار كليتك الأول.', 'error'); return false; }
        return true;
      }
      return true;
    }

    form.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-go]') : null;
      if (!b) return;
      var to = Number(b.getAttribute('data-go'));
      if (to > 1 && !checkStep(to - 1)) return;
      showStep(to);
    });

    /* ---------- القوايم المنسدلة (جامعة / كلية) ---------- */
    function buildPicker(kind) {
      var sel = kind === 'uni' ? uniSel : colSel;
      var btn = $('[data-open="' + kind + '"]', form);
      var panel = $('[data-panel="' + kind + '"]', form);
      var list = $('[data-list="' + kind + '"]', form);
      var search = $('[data-search="' + kind + '"]', form);
      var chipsBox = $('[data-chips="' + kind + '"]', form);
      if (!btn || !panel || !list) return;
      var items = kind === 'uni'
        ? AK.UNIVERSITIES.map(function (u) { return { v: u, sub: (AK.UNIVERSITY_TYPES && AK.UNIVERSITY_TYPES[u]) || '' }; })
        : Object.keys(AK.COLLEGES).map(function (c) { return { v: c, sub: '' }; });
      var filterType = 'all';

      function render() {
        var q = search ? String(search.value || '').trim() : '';
        var rows = items.filter(function (it) {
          if (kind === 'uni' && filterType !== 'all' && it.sub !== filterType) return false;
          return !q || it.v.indexOf(q) !== -1;
        });
        list.innerHTML = rows.length ? rows.map(function (it) {
          return '<button type="button" class="picker-row" data-val="' + esc(it.v) + '"><span>' + esc(it.v) + '</span>' +
            (it.sub ? '<small>· ' + esc(it.sub) + '</small>' : '') + '</button>';
        }).join('') : '<p class="hint">مفيش نتايج. جرّب حرف تاني أو اختار «أخرى».</p>';
      }

      if (kind === 'uni' && chipsBox) {
        chipsBox.innerHTML = ['الكل', 'حكومية', 'أهلية', 'خاصة', 'تكنولوجية'].map(function (t, i) {
          return '<button type="button" class="picker-chip' + (i === 0 ? ' on' : '') + '" data-type="' + (i === 0 ? 'all' : t) + '">' + t + '</button>';
        }).join('');
        chipsBox.addEventListener('click', function (e) {
          var c = e.target.closest ? e.target.closest('[data-type]') : null;
          if (!c) return;
          filterType = c.getAttribute('data-type');
          $$('.picker-chip', chipsBox).forEach(function (x) { x.classList.toggle('on', x === c); });
          render();
        });
      }

      btn.addEventListener('click', function () {
        var willOpen = panel.hidden;
        $$('.picker-panel', form).forEach(function (p) { p.hidden = true; });
        panel.hidden = !willOpen;
        if (willOpen) {
          render();
          if (search) { search.value = ''; setTimeout(function () { try { search.focus(); } catch (e) {} }, 40); }
        }
      });
      if (search) search.addEventListener('input', render);
      list.addEventListener('click', function (e) {
        var row = e.target.closest ? e.target.closest('[data-val]') : null;
        if (!row) return;
        var v = row.getAttribute('data-val');
        sel.value = v;
        btn.innerHTML = esc(v) + ' <span aria-hidden="true">▾</span>';
        panel.hidden = true;
        sel.dispatchEvent(new Event('change'));
      });
      render();
    }
    buildPicker('uni');
    buildPicker('college');

    /* ---------- المواد ---------- */
    function renderCourses() {
      var list = AK.COLLEGES[colSel.value] || [];
      chosen = [];
      if (!list.length) {
        coursesBox.innerHTML = '<p class="hint">اختار الكلية الأول عشان تظهر موادها.</p>';
        return;
      }
      coursesBox.innerHTML = list.map(function (c) {
        return '<button type="button" class="chip" data-course="' + esc(c) + '">' + esc(c) + '</button>';
      }).join('');
      $$('.chip', coursesBox).forEach(function (chip) {
        chip.addEventListener('click', function () {
          var c = chip.getAttribute('data-course');
          var i = chosen.indexOf(c);
          if (i === -1) { if (chosen.length >= 14) { toast('١٤ مادة كفاية للفصل ده.', 'warn'); return; } chosen.push(c); chip.classList.add('on'); }
          else { chosen.splice(i, 1); chip.classList.remove('on'); }
        });
      });
    }
    colSel.addEventListener('change', renderCourses);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearErrors(form); clearFormMsg(form);
      if (!checkStep(1)) { showStep(1); return; }
      if (!checkStep(2)) { showStep(2); return; }
      if (!yearSel.value) { toast('اختار سنتك الدراسية.', 'error'); showStep(3); return; }
      if (!chosen.length) { toast('اختار مادة واحدة على الأقل.', 'error'); showStep(3); return; }
      var data = {
        name: $('#name', form).value,
        email: $('#email', form).value,
        password: $('#password', form).value,
        studentId: $('#studentId', form).value,
        uni: uniSel.value,
        college: colSel.value,
        year: yearSel.value,
        section: $('#section', form).value,
        gender: $('#gender', form).value,
        semester: $('#semester', form).value,
        department: $('#department', form) ? $('#department', form).value : '',
        courses: chosen
      };
      var btn = $('button[type="submit"]', form);
      btn.disabled = true; btn.textContent = 'بنسجل…';
      AK.register(data).then(function () {
        location.href = 'app.html';
      }).catch(function (err) {
        btn.disabled = false; btn.textContent = 'إنشاء الحساب';
        var map = { name_short: '#name', email_bad: '#email', email_taken: '#email', pass_short: '#password', uni_required: '#uni', college_required: '#college', year_required: '#year', courses_required: '#courses' };
        if (err.code === 'email_taken') showStep(1);
        if (err.code === 'uni_required' || err.code === 'college_required') showStep(2);
        if (map[err.code] && $(map[err.code], form)) fieldError($(map[err.code], form), err.message);
        else formMsg(form, err.message || AK.ERR.generic, 'error');
      });
    });
  }

  /* ---------- صفحة التطبيق ---------- */
  function initApp() {
    var user = requireAuth();
    if (!user) return;
    $('#greeting').textContent = 'أهلًا، ' + user.name.split(' ')[0];
    $('#subline').textContent = user.college + ' · السنة ' + user.year + ' · ' + user.uni;
    $('#usage-line').textContent = AK.usageLeft() + ' من ' + AK.LIMITS.dailyLectures + ' محاضرات متبقية النهاردة';

    var courseSel = $('#lecture-course');
    (user.courses || []).forEach(function (c) {
      var o = document.createElement('option'); o.value = c; o.textContent = c; courseSel.appendChild(o);
    });
    var other = document.createElement('option'); other.value = 'أخرى'; other.textContent = 'مادة تانية'; courseSel.appendChild(other);

    var tabs = $$('.mode-tab');
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        tabs.forEach(function (x) { x.classList.remove('active'); });
        t.classList.add('active');
        var mode = t.getAttribute('data-mode');
        $('#file-mode').hidden = mode !== 'file';
        $('#text-mode').hidden = mode !== 'text';
      });
    });

    var pickedFile = null;
    var fileInput = $('#lecture-file');
    var fileName = $('#file-name');
    fileInput.addEventListener('change', function () {
      pickedFile = fileInput.files[0] || null;
      fileName.textContent = pickedFile ? pickedFile.name + ' · ' + Math.round(pickedFile.size / 1024) + ' كيلو' : '';
    });

    var status = $('#process-status');
    var runBtn = $('#run-btn');

    function setStatus(text, kind) {
      status.hidden = false;
      status.className = 'status ' + (kind || '');
      status.textContent = text;
    }

    runBtn.addEventListener('click', function () {
      clearFormMsg($('#upload-form'));
      if (AK.usageLeft() <= 0) { toast(AK.ERR.daily_limit, 'error'); return; }
      var title = $('#lecture-title').value.trim();
      var course = courseSel.value;
      if (title.length < 3) { toast('اكتب اسم المحاضرة (٣ حروف على الأقل).', 'error'); return; }
      var mode = $('.mode-tab.active').getAttribute('data-mode');
      var job;
      runBtn.disabled = true;

      if (mode === 'file') {
        if (!pickedFile) { runBtn.disabled = false; toast('اختار ملف الأول.', 'error'); return; }
        setStatus('بنقرا الملف…', 'busy');
        job = window.AKPdf.extract(pickedFile, function (p, total) {
          setStatus('بنقرا الصفحة ' + p + ' من ' + total + '…', 'busy');
        });
      } else {
        var text = $('#lecture-text').value;
        if (text.trim().length < 20) { runBtn.disabled = false; toast('الصق نص المحاضرة الأول.', 'error'); return; }
        job = Promise.resolve(text);
      }

      job.then(function (text) {
        if (text.length > AK.LIMITS.maxChars) {
          var e = { code: 'text_big', message: AK.ERR.text_big };
          throw e;
        }
        setStatus('بنحلل المحاضرة…', 'busy');
        return new Promise(function (resolve) { setTimeout(function () { resolve(text); }, 60); });
      }).then(function (text) {
        setStatus('بنحلل المحاضرة…', 'busy');
        var aiJob = (window.AKAI && window.AKAI.analyze) ? window.AKAI.analyze(text, title).catch(function () { return null; }) : Promise.resolve(null);
        return aiJob.then(function (ai) {
          var result = (ai && ai.ok) ? ai : AN.run(text);
          if (!result || !result.ok) throw { code: 'text_short', message: AK.ERR.text_short };
          return { result: result, text: text };
        });
      }).then(function (pack) {
        var result = pack.result;
        var text = pack.text;
        var rec = {
          title: title,
          course: course === 'أخرى' ? ($('#course-other').value.trim() || 'مادة تانية') : course,
          text: text.slice(0, AK.LIMITS.maxChars),
          result: result,
          shared: false
        };
        var saved = AK.saveLecture(rec);
        if (!saved.ok) throw saved;
        setStatus('خلصنا. بنفتح المحاضرة…', 'ok');
        location.href = 'lecture.html?id=' + encodeURIComponent(saved.lecture.id);
      }).catch(function (err) {
        runBtn.disabled = false;
        var msg = (err && err.message) || AK.ERR.generic;
        if (err && err.code === 'pdf_fail') msg = AK.ERR.pdf_fail;
        setStatus(msg, 'error');
      });
    });

    renderMyLectures();
    renderLibraryPreview();
  }

  function lectureCard(lec, opts) {
    opts = opts || {};
    var r = lec.result;
    return '<article class="lec-card">' +
      '<div class="lec-card-top"><h3><a href="lecture.html?id=' + encodeURIComponent(lec.id) + '">' + esc(lec.title) + '</a></h3>' +
      (lec.shared ? '<span class="badge">مشتركة</span>' : '') + '</div>' +
      '<p class="lec-card-meta">' + esc(lec.course || '—') + ' · ' + AK.ago(lec.createdAt) + ' · ' + AK.num(r.stats.words) + ' كلمة</p>' +
      '<p class="lec-card-snip">' + esc((r.summary[0] || '').slice(0, 120)) + (r.summary[0] && r.summary[0].length > 120 ? '…' : '') + '</p>' +
      '<div class="lec-card-actions">' +
        '<a class="btn btn-ghost btn-sm" href="lecture.html?id=' + encodeURIComponent(lec.id) + '">افتح</a>' +
        (opts.owner ? '<button class="btn btn-ghost btn-sm" data-share="' + lec.id + '" type="button">' + (lec.shared ? 'إلغاء المشاركة' : 'شارك') + '</button>' +
          '<button class="btn btn-ghost btn-sm danger" data-del="' + lec.id + '" type="button">حذف</button>' : '') +
      '</div></article>';
  }

  function renderMyLectures() {
    var list = AK.myLectures();
    var host = $('#my-lectures');
    var empty = $('#empty-lectures');
    var search = $('#search-lectures');
    var query = (search && search.value || '').trim().toLowerCase();
    var shown = query ? list.filter(function (l) {
      return (l.title + ' ' + (l.course || '')).toLowerCase().indexOf(query) !== -1;
    }) : list;

    $('#count-lectures').textContent = AK.num(list.length);
    $('#count-words').textContent = AK.num(list.reduce(function (a, l) { return a + (l.result.stats.words || 0); }, 0));

    if (!shown.length) {
      host.innerHTML = '';
      empty.hidden = false;
      return;
    }
    empty.hidden = true;
    host.innerHTML = shown.slice(0, 30).map(function (l) { return lectureCard(l, { owner: true }); }).join('');
    $$('[data-del]', host).forEach(function (b) {
      b.addEventListener('click', function () {
        if (!confirm('تحذف المحاضرة دي؟')) return;
        AK.deleteLecture(b.getAttribute('data-del'));
        renderMyLectures(); renderLibraryPreview();
        toast('اتحذفت.', 'ok');
      });
    });
    $$('[data-share]', host).forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-share');
        var lec = AK.getLecture(id);
        AK.setShared(id, !lec.shared);
        renderMyLectures(); renderLibraryPreview();
        toast(lec.shared ? 'اتشالت من المكتبة.' : 'بقت في مكتبة الكلية.', 'ok');
      });
    });
    if (search && !search.dataset.bound) {
      search.dataset.bound = '1';
      search.addEventListener('input', renderMyLectures);
    }
  }

  function renderLibraryPreview() {
    var host = $('#library-preview');
    if (!host) return;
    var list = AK.libraryLectures();
    if (!list.length) {
      host.innerHTML = '<p class="hint">لسه مفيش محاضرات مشتركة في ' + esc(AK.currentUser().college) + '. أول واحد يشارك، الكل يستفيد.</p>';
      return;
    }
    host.innerHTML = list.slice(0, 3).map(function (l) { return lectureCard(l, { owner: false }); }).join('');
  }

  /* ---------- صفحة المحاضرة ---------- */
  function initLecture() {
    var user = requireAuth();
    if (!user) return;
    var id = AK.qs('id');
    var lec = id ? AK.getLecture(id) : null;
    if (!lec) {
      $('#lecture-body').innerHTML = '<div class="empty"><h2>المحاضرة مش موجودة</h2><p>يمكن اتحذفت أو اللينك مش صح.</p>' +
        '<a class="btn btn-primary" href="app.html">ارجع للرئيسية</a></div>';
      return;
    }
    document.title = lec.title + ' · معيدك AK';
    renderLecture(lec, { owner: lec.userId === user.id });
  }

  /* ---------- صفحة المكتبة ---------- */
  function initLibrary() {
    var user = requireAuth();
    if (!user) return;
    $('#library-college').textContent = user.college;
    var list = AK.libraryLectures();
    var host = $('#library-list');
    var search = $('#search-library');
    var courseSel = $('#filter-course');

    var courses = {};
    list.forEach(function (l) { if (l.course) courses[l.course] = 1; });
    Object.keys(courses).forEach(function (c) {
      var o = document.createElement('option'); o.value = c; o.textContent = c; courseSel.appendChild(o);
    });

    function render() {
      var q = (search.value || '').trim().toLowerCase();
      var course = courseSel.value;
      var shown = list.filter(function (l) {
        if (course && l.course !== course) return false;
        if (q && (l.title + ' ' + (l.course || '')).toLowerCase().indexOf(q) === -1) return false;
        return true;
      });
      if (!shown.length) {
        host.innerHTML = '<div class="empty"><h2>مفيش محاضرات هنا لسه</h2><p>المكتبة بتتجمع من محاضرات الطلاب اللي بيشاركوها في نفس الكلية.</p>' +
          '<a class="btn btn-primary" href="app.html">شارك أول محاضرة</a></div>';
        return;
      }
      host.innerHTML = shown.map(function (l) { return lectureCard(l, { owner: l.userId === user.id }); }).join('');
    }
    search.addEventListener('input', render);
    courseSel.addEventListener('change', render);
    render();
  }

  /* ---------- صفحة الحساب ---------- */
  function initAccount() {
    var user = requireAuth();
    if (!user) return;
    $('#acc-name').value = user.name;
    $('#acc-email').value = user.email;
    $('#acc-student-id').value = user.studentId || '';
    $('#acc-uni').value = user.uni;
    $('#acc-college').value = user.college;
    $('#acc-year').value = user.year;
    $('#acc-semester').value = user.semester || '';
    $('#acc-section').value = user.section || 'weekly';
    $('#acc-usage').textContent = AK.usageOf(user.id).count + ' / ' + AK.LIMITS.dailyLectures + ' النهاردة';
    $('#acc-lectures').textContent = AK.num(AK.myLectures().length);

    $('#profile-form').addEventListener('submit', function (e) {
      e.preventDefault();
      AK.updateUser({
        name: $('#acc-name').value.trim() || user.name,
        studentId: $('#acc-student-id').value.trim(),
        semester: $('#acc-semester').value.trim(),
        section: $('#acc-section').value
      });
      toast('البيانات اتحدثت.', 'ok');
      mountHeader();
    });

    $('#password-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var form = e.target;
      clearFormMsg(form);
      AK.changePassword($('#old-pass').value, $('#new-pass').value).then(function () {
        form.reset();
        formMsg(form, 'الباسورد اتغير.', 'ok');
      }).catch(function (err) { formMsg(form, err.message || AK.ERR.generic, 'error'); });
    });

    $('#export-btn').addEventListener('click', function () {
      var data = { user: { name: user.name, email: user.email, college: user.college, uni: user.uni, year: user.year }, lectures: AK.myLectures() };
      download('mo3eedak-' + safeName(user.name) + '.json', JSON.stringify(data, null, 2), 'application/json');
    });

    $('#delete-account-btn').addEventListener('click', function () {
      if (!confirm('ده هيمسح حسابك وكل محاضراتك من الجهاز نهائيًا. متأكد؟')) return;
      AK.deleteAccount();
      location.href = 'login.html';
    });
  }

  /* ---------- صفحة التجربة ---------- */
  function initDemo() {
    var host = $('#demo-body');
    var sample = document.getElementById('demo-text').textContent.trim();
    var result = AN.run(sample);
    var lec = {
      title: 'محاضرة تجريبية — تطبيع قواعد البيانات',
      course: 'قواعد البيانات',
      college: 'كلية الحاسبات والمعلومات',
      createdAt: Date.now(),
      text: sample,
      result: result
    };
    renderLecture(lec, { owner: false, badge: false });
  }

  /* ---------- PWA ---------- */
  var installEvent = null;
  function initPwa() {
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    }
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      installEvent = e;
      $$('[data-install]').forEach(function (b) { b.hidden = false; });
    });
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-install]');
      if (!btn) return;
      if (installEvent) {
        installEvent.prompt();
        installEvent = null;
      } else {
        toast('من قايمة المتصفح اختار «إضافة للشاشة الرئيسية».', 'info');
      }
    });
  }

  /* ---------- التشغيل ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    mountHeader();
    initPwa();
    var page = document.body.getAttribute('data-page');
    try {
      if (page === 'login') initLogin();
      else if (page === 'register') initRegister();
      else if (page === 'app') initApp();
      else if (page === 'lecture') initLecture();
      else if (page === 'library') initLibrary();
      else if (page === 'account') initAccount();
      else if (page === 'demo') initDemo();
      else if (page === 'home') {
        if (AK.currentUser()) location.replace('app.html');
      }
    } catch (err) {
      console.error(err);
      toast(AK.ERR.generic, 'error');
    }
  });
})();
