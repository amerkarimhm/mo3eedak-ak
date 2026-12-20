/* ============================================================
   معيدك AK — قراءة الملفات: PDF عن طريق pdf.js من CDN + ملفات نصية
   ============================================================ */
(function (root) {
  'use strict';
  var CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  var loaded = false;

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = function () { reject(new Error('cdn')); };
      document.head.appendChild(s);
    });
  }

  function ensurePdfJs() {
    if (loaded && root.pdfjsLib) return Promise.resolve(root.pdfjsLib);
    if (root.pdfjsLib) { loaded = true; return Promise.resolve(root.pdfjsLib); }
    return loadScript(CDN + 'pdf.min.js')
      .then(function () {
        if (!root.pdfjsLib) throw new Error('cdn');
        root.pdfjsLib.GlobalWorkerOptions.workerSrc = CDN + 'pdf.worker.min.js';
        loaded = true;
        return root.pdfjsLib;
      });
  }

  function extractPdf(file, onProgress) {
    var LIMITS = root.AK.LIMITS;
    return ensurePdfJs().then(function (pdfjs) {
      return file.arrayBuffer().then(function (buf) {
        return pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
      });
    }).then(function (doc) {
      var pages = Math.min(doc.numPages, 200);
      var out = [];
      var chain = Promise.resolve();
      for (var i = 1; i <= pages; i++) {
        (function (pageNum) {
          chain = chain.then(function () {
            return doc.getPage(pageNum).then(function (page) {
              return page.getTextContent().then(function (content) {
                var line = '';
                var lastY = null;
                var parts = [];
                content.items.forEach(function (item) {
                  if (lastY !== null && Math.abs(item.transform[5] - lastY) > 3) { parts.push(line); line = ''; }
                  line += item.str;
                  lastY = item.transform[5];
                });
                if (line) parts.push(line);
                out.push(parts.join('\n'));
                if (onProgress) onProgress(pageNum, pages);
              });
            });
          });
        })(i);
      }
      return chain.then(function () {
        var text = out.join('\n\n');
        if (text.replace(/\s+/g, '').length < 200) {
          var e = new Error('empty');
          e.code = 'pdf_fail';
          throw e;
        }
        if (text.length > LIMITS.maxChars) text = text.slice(0, LIMITS.maxChars);
        return text;
      });
    }).catch(function (err) {
      if (err && err.code === 'pdf_fail') throw err;
      var e = new Error('pdf_fail');
      e.code = 'pdf_fail';
      throw e;
    });
  }

  function extractTextFile(file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(String(fr.result || '')); };
      fr.onerror = function () { reject({ code: 'generic', message: root.AK.ERR.generic }); };
      fr.readAsText(file, 'utf-8');
    });
  }

  function extract(file, onProgress) {
    var LIMITS = root.AK.LIMITS;
    if (!file) return Promise.reject({ code: 'generic', message: root.AK.ERR.generic });
    if (file.size > LIMITS.maxFileMB * 1024 * 1024) {
      return Promise.reject({ code: 'file_big', message: root.AK.ERR.file_big });
    }
    var name = (file.name || '').toLowerCase();
    if (/\.pdf$/.test(name) || file.type === 'application/pdf') return extractPdf(file, onProgress);
    if (/\.(txt|md|text)$/.test(name) || /^text\//.test(file.type)) return extractTextFile(file);
    return Promise.reject({ code: 'file_type', message: root.AK.ERR.file_type });
  }

  root.AKPdf = { extract: extract };
})(window);
