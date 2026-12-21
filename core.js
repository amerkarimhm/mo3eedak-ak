/* ============================================================
   معيدك AK — النواة: الهوية، الحسابات، التخزين، الحدود، الكتالوج
   كود أصلي بالكامل. مفيش أي مكتبة خارجية.
   ============================================================ */
(function (root) {
  'use strict';

  var SITE = {
    brand: 'Mo3eedak',
    brandLatin: 'Mo3eedak — Amer Karim',
    tagline: 'مساعدك الأكاديمي',
    owner: 'Eng Amer Karim',
    siteUrl: 'https://mo3eedak.pages.dev/',
    original: 'https://mo3eed.mo3eed.workers.dev/'
  };

  var LIMITS = {
    maxFileMB: 15,
    maxChars: 120000,
    minWords: 60,
    dailyLectures: 6,
    passMin: 8,
    nameMin: 3,
    maxLectures: 200
  };

  var ERR = {
    name_short: 'الاسم لازم ٣ حروف على الأقل.',
    email_bad: 'اكتب إيميل صح، مثال: name@example.com.',
    email_taken: 'الإيميل ده متسجل قبل كده. جرّب تدخل بدل ما تعمل حساب جديد.',
    pass_short: 'الباسورد لازم ٨ حروف على الأقل.',
    pass_wrong: 'الباسورد غلط.',
    no_user: 'مفيش حساب بالإيميل ده.',
    uni_required: 'اختار الجامعة.',
    college_required: 'اختار الكلية.',
    year_required: 'اختار السنة الدراسية.',
    courses_required: 'اختار مادة واحدة على الأقل.',
    login_required: 'لازم تسجل دخول الأول.',
    file_type: 'الملف لازم يكون PDF أو نص (txt / md). الصور مش مدعومة في النسخة دي.',
    file_big: 'الملف أكبر من ' + LIMITS.maxFileMB + ' ميجا. قسّمه أو ارفع الجزء المهم.',
    text_short: 'النص قصير جدًا للمعالجة. محتاج ' + LIMITS.minWords + ' كلمة على الأقل — الصق نص المحاضرة كامل.',
    text_big: 'النص أطول من ' + LIMITS.maxChars.toLocaleString('en') + ' حرف. ارفع محاضرة واحدة في المرة.',
    daily_limit: 'خلصت حد اليوم (' + LIMITS.dailyLectures + ' محاضرات). الحد بيتجدد بعد نص الليل.',
    pdf_fail: 'مقدرتش أقرا الـ PDF. لو الملف صور ممسوحة (سكانر) اكتب النص أو الصقه.',
    storage_full: 'مساحة التخزين في المتصفح امتلت. امسح محاضرة قديمة وجرّب تاني.',
    lecture_limit: 'وصلت لحد ' + LIMITS.maxLectures + ' محاضرة محفوظة. امسح بعض القديم.',
    generic: 'حصلت مشكلة. جرّب تاني.'
  };

  /* ---------- الكتالوج ---------- */
  /* الجامعات ونوعها (حكومية / أهلية / خاصة / تكنولوجية) */
  var UNI_TYPES = {
    'جامعة القاهرة': 'حكومية', 'جامعة عين شمس': 'حكومية', 'جامعة الإسكندرية': 'حكومية',
    'جامعة المنصورة': 'حكومية', 'جامعة طنطا': 'حكومية', 'جامعة الزقازيق': 'حكومية',
    'جامعة حلوان': 'حكومية', 'جامعة بنها': 'حكومية', 'جامعة كفر الشيخ': 'حكومية',
    'جامعة المنوفية': 'حكومية', 'جامعة أسيوط': 'حكومية', 'جامعة المنيا': 'حكومية',
    'جامعة سوهاج': 'حكومية', 'جامعة قناة السويس': 'حكومية', 'جامعة بورسعيد': 'حكومية',
    'جامعة أسوان': 'حكومية', 'جامعة الأقصر': 'حكومية', 'جامعة الفيوم': 'حكومية',
    'جامعة بني سويف': 'حكومية', 'جامعة جنوب الوادي': 'حكومية', 'جامعة دمياط': 'حكومية',
    'جامعة السويس': 'حكومية', 'جامعة العريش': 'حكومية', 'جامعة الوادي الجديد': 'حكومية',
    'جامعة مطروح': 'حكومية', 'جامعة الغردقة': 'حكومية', 'جامعة الأزهر': 'حكومية',
    'جامعة النيل': 'أهلية', 'جامعة العلمين الدولية': 'أهلية', 'جامعة الجلالة': 'أهلية',
    'جامعة الملك سلمان الدولية': 'أهلية', 'جامعة مصر للمعلوماتية': 'أهلية',
    'جامعة المنصورة الجديدة': 'أهلية', 'جامعة الإسماعيلية الجديدة': 'أهلية',
    'جامعة ٦ أكتوبر للعلوم الحديثة والآداب': 'خاصة', 'جامعة حورس': 'خاصة',
    'جامعة مصر للعلوم والتكنولوجيا': 'خاصة', 'الجامعة الأمريكية بالقاهرة': 'خاصة',
    'الجامعة الألمانية بالقاهرة': 'خاصة', 'الجامعة البريطانية في مصر': 'خاصة',
    'الجامعة الفرنسية في مصر': 'خاصة', 'الجامعة الروسية': 'خاصة',
    'جامعة بدر بالقاهرة': 'خاصة', 'جامعة فاروس': 'خاصة', 'جامعة مصر الدولية': 'خاصة',
    'جامعة الدلتا للعلوم والتكنولوجيا': 'خاصة', 'جامعة سيناء': 'خاصة',
    'جامعة بني سويف التكنولوجية': 'تكنولوجية', 'جامعة قويسنا التكنولوجية': 'تكنولوجية',
    'جامعة ٦ أكتوبر التكنولوجية': 'تكنولوجية', 'جامعة برج العرب التكنولوجية': 'تكنولوجية',
    'جامعة أسيوط الجديدة التكنولوجية': 'تكنولوجية', 'جامعة شرق بورسعيد التكنولوجية': 'تكنولوجية',
    'جامعة سمنود التكنولوجية': 'تكنولوجية', 'جامعة طيبة التكنولوجية': 'تكنولوجية',
    'جامعة أخرى': ''
  };
  var UNIVERSITIES = Object.keys(UNI_TYPES);

  var COLLEGES = {
    'كلية الهندسة': ['رياضيات ١', 'رياضيات ٢', 'فيزياء عامة', 'كيمياء عامة', 'ميكانيكا', 'رسم هندسي', 'مقاومة المواد', 'تحليل إنشائي', 'ميكانيكا الموائع', 'ديناميكا حرارية', 'إلكترونيات', 'دوائر كهربية', 'هندسة البرمجيات', 'برمجة', 'إدارة مشروعات', 'مساحة'],
    'كلية الحاسبات والمعلومات': ['مقدمة في الحاسبات', 'برمجة ١', 'برمجة ٢', 'هياكل البيانات', 'تحليل الخوارزميات', 'رياضيات متقطعة', 'نظم التشغيل', 'شبكات الحاسب', 'قواعد البيانات', 'هندسة البرمجيات', 'الذكاء الاصطناعي', 'تعلّم الآلة', 'أمن المعلومات', 'الحوسبة السحابية', 'تفاعل الإنسان والحاسوب', 'معالجة الصور'],
    'كلية العلوم': ['فيزياء عامة', 'كيمياء عضوية', 'كيمياء غير عضوية', 'تفاضل وتكامل', 'جبر خطي', 'إحصاء واحتمالات', 'أحياء عامة', 'جيولوجيا', 'رياضيات بحتة', 'ميكانيكا كلاسيكية', 'فيزياء حديثة'],
    'كلية التجارة': ['محاسبة مالية', 'محاسبة تكاليف', 'اقتصاد جزئي', 'اقتصاد كلي', 'إدارة أعمال', 'إحصاء', 'تمويل', 'تسويق', 'مراجعة', 'نظم معلومات إدارية'],
    'كلية الطب': ['تشريح', 'فسيولوجي', 'كيمياء حيوية', 'هستولوجي', 'ميكروبولوجي', 'باثولوجي', 'فارماكولوجي', 'طب مجتمع'],
    'كلية الصيدلة': ['صيدلانيات', 'كيمياء صيدلية', 'عقاقير', 'فارماكولوجي', 'سموم', 'ميكروبولوجي صيدلي'],
    'كلية الأسنان': ['تشريح الأسنان', 'مواد الأسنان', 'تركيبات ثابتة', 'تركيبات متحركة', 'لب الأسنان'],
    'كلية التمريض': ['أساسيات التمريض', 'تمريض باطني', 'تمريض جراحي', 'تمريض أطفال', 'تمريض نساء وتوليد'],
    'كلية الزراعة': ['إنتاج نباتي', 'إنتاج حيواني', 'أراضي ومياه', 'كيمياء زراعية', 'اقتصاد زراعي'],
    'كلية التربية': ['أصول التربية', 'علم النفس التربوي', 'مناهج وطرق تدريس', 'تقويم تربوي'],
    'كلية الحقوق': ['مدخل للقانون', 'قانون مدني', 'قانون جنائي', 'قانون دستوري', 'قانون تجاري'],
    'كلية الآداب': ['لغة عربية', 'لغة إنجليزية', 'تاريخ', 'جغرافيا', 'فلسفة', 'علم اجتماع'],
    'كلية الإعلام': ['مدخل للإعلام', 'صحافة', 'إذاعة وتلفزيون', 'علاقات عامة', 'إعلام رقمي'],
    'كلية الفنون التطبيقية': ['تصميم صناعي', 'تصميم جرافيك', 'تصميم داخلي', 'خامات'],
    'كلية أخرى': ['مادة ١', 'مادة ٢']
  };

  var YEARS = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة'];

  /* ---------- تخزين ---------- */
  var K = { users: 'ak.users', session: 'ak.session', lectures: 'ak.lectures', usage: 'ak.usage', settings: 'ak.settings' };

  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var v = JSON.parse(raw);
      return (v === null || v === undefined) ? fallback : v;
    } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { return false; }
  }
  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  /* ---------- تشفير الباسورد ---------- */
  function toHex(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('00' + b.toString(16)).slice(-2); }).join('');
  }
  function randomSalt() {
    var a = new Uint8Array(16);
    if (root.crypto && root.crypto.getRandomValues) root.crypto.getRandomValues(a);
    else for (var i = 0; i < 16; i++) a[i] = Math.floor(Math.random() * 256);
    return toHex(a);
  }
  function weakHash(pass, salt) {
    var h = 2166136261 >>> 0;
    var s = salt + '|' + pass + '|ak-mo3eedak';
    for (var round = 0; round < 8000; round++) {
      for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
      s = String(h);
    }
    return 'weak$' + h.toString(16);
  }
  function hashPass(pass, salt) {
    if (root.crypto && root.crypto.subtle && root.crypto.subtle.importKey) {
      var enc = new TextEncoder();
      return root.crypto.subtle.importKey('raw', enc.encode(pass), { name: 'PBKDF2' }, false, ['deriveBits'])
        .then(function (key) {
          return root.crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 120000, hash: 'SHA-256' }, key, 256);
        })
        .then(function (bits) { return 'pbkdf2$120000$' + toHex(bits); })
        .catch(function () { return weakHash(pass, salt); });
    }
    return Promise.resolve(weakHash(pass, salt));
  }

  /* ---------- الحسابات ---------- */
  function users() { return read(K.users, []); }
  function saveUsers(list) { return write(K.users, list); }

  function findUserByEmail(email) {
    var e = String(email || '').trim().toLowerCase();
    return users().filter(function (u) { return u.email === e; })[0] || null;
  }

  function validEmail(e) { return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(String(e || '').trim()); }

  function register(data) {
    data = data || {};
    var name = String(data.name || '').trim();
    var email = String(data.email || '').trim().toLowerCase();
    if (name.length < LIMITS.nameMin) return Promise.reject({ code: 'name_short', message: ERR.name_short });
    if (!validEmail(email)) return Promise.reject({ code: 'email_bad', message: ERR.email_bad });
    if (String(data.password || '').length < LIMITS.passMin) return Promise.reject({ code: 'pass_short', message: ERR.pass_short });
    if (!data.uni) return Promise.reject({ code: 'uni_required', message: ERR.uni_required });
    if (!data.college) return Promise.reject({ code: 'college_required', message: ERR.college_required });
    if (!data.year) return Promise.reject({ code: 'year_required', message: ERR.year_required });
    if (!data.courses || !data.courses.length) return Promise.reject({ code: 'courses_required', message: ERR.courses_required });
    if (findUserByEmail(email)) return Promise.reject({ code: 'email_taken', message: ERR.email_taken });

    var salt = randomSalt();
    return hashPass(data.password, salt).then(function (hash) {
      var list = users();
      var user = {
        id: uid('u'),
        name: name,
        email: email,
        salt: salt,
        hash: hash,
        studentId: String(data.studentId || '').trim(),
        uni: data.uni,
        college: data.college,
        year: data.year,
        section: data.section || 'weekly',
        gender: data.gender || '',
        semester: String(data.semester || '').trim(),
        department: String(data.department || '').trim(),
        courses: data.courses.slice(0, 14),
        createdAt: Date.now()
      };
      list.push(user);
      if (!saveUsers(list)) return Promise.reject({ code: 'storage_full', message: ERR.storage_full });
      write(K.session, { userId: user.id, at: Date.now() });
      return user;
    });
  }

  function login(email, password) {
    var u = findUserByEmail(email);
    if (!u) return Promise.reject({ code: 'no_user', message: ERR.no_user });
    return hashPass(String(password || ''), u.salt).then(function (hash) {
      if (hash !== u.hash) return Promise.reject({ code: 'pass_wrong', message: ERR.pass_wrong });
      write(K.session, { userId: u.id, at: Date.now() });
      return u;
    });
  }

  function currentUser() {
    var s = read(K.session, null);
    if (!s || !s.userId) return null;
    return users().filter(function (u) { return u.id === s.userId; })[0] || null;
  }

  function logout() { try { localStorage.removeItem(K.session); } catch (e) {} }

  function updateUser(patch) {
    var u = currentUser();
    if (!u) return null;
    var list = users().map(function (x) {
      if (x.id !== u.id) return x;
      return Object.assign({}, x, patch);
    });
    saveUsers(list);
    return currentUser();
  }

  function changePassword(oldPass, newPass) {
    var u = currentUser();
    if (!u) return Promise.reject({ code: 'login_required', message: ERR.login_required });
    if (String(newPass || '').length < LIMITS.passMin) return Promise.reject({ code: 'pass_short', message: ERR.pass_short });
    return hashPass(String(oldPass || ''), u.salt).then(function (hash) {
      if (hash !== u.hash) return Promise.reject({ code: 'pass_wrong', message: ERR.pass_wrong });
      var salt = randomSalt();
      return hashPass(newPass, salt).then(function (h2) {
        updateUser({ salt: salt, hash: h2 });
        return true;
      });
    });
  }

  function deleteAccount() {
    var u = currentUser();
    if (!u) return false;
    saveUsers(users().filter(function (x) { return x.id !== u.id; }));
    saveLectures(lectures().filter(function (l) { return l.userId !== u.id; }));
    var usage = read(K.usage, {}); delete usage[u.id]; write(K.usage, usage);
    logout();
    return true;
  }

  /* ---------- المحاضرات ---------- */
  function lectures() { return read(K.lectures, []); }
  function saveLectures(list) { return write(K.lectures, list); }

  function myLectures() {
    var u = currentUser();
    if (!u) return [];
    return lectures().filter(function (l) { return l.userId === u.id; })
      .sort(function (a, b) { return b.createdAt - a.createdAt; });
  }

  function getLecture(id) {
    var u = currentUser();
    var l = lectures().filter(function (x) { return x.id === id; })[0] || null;
    if (!l) return null;
    if (u && l.userId === u.id) return l;
    if (l.shared) return l;
    return null;
  }

  function saveLecture(record) {
    var u = currentUser();
    if (!u) return { ok: false, code: 'login_required', message: ERR.login_required };
    var list = lectures();
    if (list.filter(function (l) { return l.userId === u.id; }).length >= LIMITS.maxLectures) {
      return { ok: false, code: 'lecture_limit', message: ERR.lecture_limit };
    }
    record.id = record.id || uid('lec');
    record.userId = u.id;
    record.createdAt = record.createdAt || Date.now();
    record.college = u.college;
    record.uni = u.uni;
    record.ownerName = u.name;
    list.push(record);
    if (!saveLectures(list)) return { ok: false, code: 'storage_full', message: ERR.storage_full };
    bumpUsage();
    return { ok: true, lecture: record };
  }

  function deleteLecture(id) {
    var u = currentUser();
    if (!u) return false;
    var before = lectures().length;
    saveLectures(lectures().filter(function (l) { return !(l.id === id && l.userId === u.id); }));
    return lectures().length < before;
  }

  function setShared(id, shared) {
    var u = currentUser();
    if (!u) return false;
    var found = false;
    var list = lectures().map(function (l) {
      if (l.id === id && l.userId === u.id) { found = true; return Object.assign({}, l, { shared: !!shared }); }
      return l;
    });
    if (found) saveLectures(list);
    return found;
  }

  function libraryLectures() {
    var u = currentUser();
    if (!u) return [];
    return lectures()
      .filter(function (l) { return l.shared && l.college === u.college; })
      .sort(function (a, b) { return b.createdAt - a.createdAt; });
  }

  /* ---------- حد الاستخدام اليومي ---------- */
  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  function usageOf(userId) {
    var all = read(K.usage, {});
    var rec = all[userId] || { date: todayKey(), count: 0 };
    if (rec.date !== todayKey()) rec = { date: todayKey(), count: 0 };
    return rec;
  }
  function bumpUsage() {
    var u = currentUser();
    if (!u) return;
    var all = read(K.usage, {});
    var rec = usageOf(u.id);
    rec.count += 1;
    all[u.id] = rec;
    write(K.usage, all);
  }
  function usageLeft() {
    var u = currentUser();
    if (!u) return 0;
    return Math.max(0, LIMITS.dailyLectures - usageOf(u.id).count);
  }

  /* ---------- أدوات ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(n) { return Number(n || 0).toLocaleString('en-US'); }
  function arDate(ts) {
    var d = new Date(ts);
    var pad = function (x) { return (x < 10 ? '0' : '') + x; };
    return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() + ' — ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function ago(ts) {
    var s = Math.floor((Date.now() - ts) / 1000);
    if (s < 60) return 'دلوقتي';
    var m = Math.floor(s / 60);
    if (m < 60) return 'من ' + m + ' دقيقة';
    var h = Math.floor(m / 60);
    if (h < 24) return 'من ' + h + ' ساعة';
    var d = Math.floor(h / 24);
    if (d === 1) return 'امبارح';
    if (d < 30) return 'من ' + d + ' يوم';
    return arDate(ts).split(' — ')[0];
  }
  function qs(name) {
    return new URLSearchParams(location.search).get(name);
  }

  root.AK = {
    SITE: SITE, LIMITS: LIMITS, ERR: ERR,
    UNIVERSITIES: UNIVERSITIES, UNIVERSITY_TYPES: UNI_TYPES, COLLEGES: COLLEGES, YEARS: YEARS,
    register: register, login: login, logout: logout, currentUser: currentUser,
    updateUser: updateUser, changePassword: changePassword, deleteAccount: deleteAccount,
    findUserByEmail: findUserByEmail, validEmail: validEmail,
    myLectures: myLectures, getLecture: getLecture, saveLecture: saveLecture,
    deleteLecture: deleteLecture, setShared: setShared, libraryLectures: libraryLectures,
    usageOf: usageOf, usageLeft: usageLeft, todayKey: todayKey,
    esc: esc, num: num, arDate: arDate, ago: ago, qs: qs, uid: uid, read: read, write: write,
    hashPass: hashPass, randomSalt: randomSalt
  };
})(typeof window !== 'undefined' ? window : globalThis);
