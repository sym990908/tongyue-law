// Progressive enhancement: mobile nav, contact form, blog category filter, and Pagefind search.
(function () {
  'use strict';

  // 1. Mobile navigation toggle
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? toggle.dataset.close : toggle.dataset.open;
    });
  }

  // 2. Blog category filter & Pagefind client-side full-text search
  var blogTool = document.getElementById('blog-tools');
  if (blogTool) {
    var listEl = document.getElementById('post-list');
    var items = listEl ? Array.prototype.slice.call(listEl.querySelectorAll('[data-category]')) : [];
    var buttons = Array.prototype.slice.call(blogTool.querySelectorAll('[data-cat-btn]'));
    var searchInput = document.getElementById('blog-search-input');
    var clearBtn = document.getElementById('blog-search-clear');
    var resultsBox = document.getElementById('blog-search-results');
    var statusBox = document.getElementById('blog-search-status');
    var emptyCatEl = document.getElementById('blog-cat-empty');
    var lang = blogTool.dataset.lang || 'zh';
    var pagefindUrl = blogTool.dataset.pagefindUrl || '/pagefind/pagefind.js';
    var basePrefix = pagefindUrl.replace(/\/pagefind\/pagefind\.js$/, '');

    function applyCategory(cat) {
      var shown = 0;
      buttons.forEach(function (btn) {
        var active = btn.dataset.catBtn === cat;
        btn.setAttribute('aria-pressed', String(active));
        btn.classList.toggle('active', active);
      });
      items.forEach(function (li) {
        var match = cat === 'all' || li.dataset.category === cat;
        li.hidden = !match;
        if (match) shown += 1;
      });
      if (emptyCatEl) emptyCatEl.hidden = shown > 0;
    }

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cat = btn.dataset.catBtn || 'all';
        applyCategory(cat);
        var u = new URL(location.href);
        if (cat === 'all') u.searchParams.delete('category');
        else u.searchParams.set('category', cat);
        history.replaceState(null, '', u.toString());
      });
    });

    var initCat = new URLSearchParams(location.search).get('category');
    if (initCat && buttons.some(function (b) { return b.dataset.catBtn === initCat; })) {
      applyCategory(initCat);
    }

    // Pagefind lazy loader
    var pfPromise = null;
    function loadPagefind() {
      if (!pfPromise) {
        pfPromise = import(pagefindUrl)
          .then(function (mod) {
            return mod.init ? Promise.resolve(mod.init()).then(function () { return mod; }) : mod;
          })
          .catch(function () { return null; });
      }
      return pfPromise;
    }

    function resetSearch() {
      if (resultsBox) { resultsBox.textContent = ''; resultsBox.hidden = true; }
      if (statusBox) { statusBox.textContent = ''; statusBox.hidden = true; }
      if (listEl) listEl.hidden = false;
      if (clearBtn) clearBtn.hidden = true;
    }

    var timer = null;
    function runSearch(query) {
      var q = query.trim();
      if (!q) { resetSearch(); return; }
      if (clearBtn) clearBtn.hidden = false;
      if (listEl) listEl.hidden = true;
      if (statusBox) {
        statusBox.hidden = false;
        statusBox.textContent = blogTool.dataset.msgLoading || '…';
      }
      loadPagefind().then(function (pf) {
        if (!pf) {
          // Fallback: simple client-side substring search over DOM cards
          var qLower = q.toLowerCase();
          var matched = items.filter(function (li) {
            return (li.textContent || '').toLowerCase().indexOf(qLower) !== -1;
          });
          if (resultsBox) resultsBox.hidden = true;
          if (listEl) listEl.hidden = false;
          items.forEach(function (li) { li.hidden = matched.indexOf(li) === -1; });
          if (statusBox) {
            statusBox.hidden = false;
            statusBox.textContent = matched.length
              ? (blogTool.dataset.msgCount || '{n}').replace('{n}', String(matched.length))
              : (blogTool.dataset.msgEmpty || '');
          }
          return;
        }
        return pf.search(q, { filters: { lang: lang } }).then(function (res) {
          if (!resultsBox || !statusBox) return;
          resultsBox.textContent = '';
          if (!res || !res.results || !res.results.length) {
            resultsBox.hidden = true;
            statusBox.hidden = false;
            statusBox.textContent = blogTool.dataset.msgEmpty || '';
            return;
          }
          statusBox.hidden = false;
          statusBox.textContent = (blogTool.dataset.msgCount || '{n}').replace('{n}', String(res.results.length));
          resultsBox.hidden = false;
          return Promise.all(res.results.slice(0, 15).map(function (r) { return r.data(); })).then(function (docs) {
            docs.forEach(function (doc) {
              var li = document.createElement('li');
              li.className = 'search-hit';
              var a = document.createElement('a');
              a.href = basePrefix && doc.url.indexOf(basePrefix + '/') !== 0 ? basePrefix + doc.url : doc.url;
              var h3 = document.createElement('h3');
              h3.textContent = (doc.meta && doc.meta.title) || doc.url;
              var p = document.createElement('p');
              // Pagefind excerpt only contains <mark> tags; sanitize defensively
              var tmp = document.createElement('div');
              tmp.innerHTML = doc.excerpt || '';
              p.textContent = tmp.textContent || '';
              a.appendChild(h3);
              a.appendChild(p);
              li.appendChild(a);
              resultsBox.appendChild(li);
            });
          });
        });
      });
    }

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        clearTimeout(timer);
        var val = searchInput.value;
        timer = setTimeout(function () { runSearch(val); }, 180);
      });
      searchInput.addEventListener('focus', function () { loadPagefind(); }, { once: true });
    }
    if (clearBtn && searchInput) {
      clearBtn.addEventListener('click', function () {
        searchInput.value = '';
        resetSearch();
        var activeBtn = blogTool.querySelector('[data-cat-btn].active');
        applyCategory(activeBtn ? activeBtn.dataset.catBtn : 'all');
        searchInput.focus();
      });
    }
  }

  // 3. Contact form submission
  var form = document.getElementById('contact-form');
  if (!form) return;
  var status = form.querySelector('.form-status');
  var button = form.querySelector('button[type="submit"]');
  var d = form.dataset;

  function show(kind, text, withMail) {
    status.className = 'form-status ' + kind;
    status.textContent = text;
    if (withMail) {
      var a = document.createElement('a');
      a.href = mailtoLink();
      a.textContent = ' ' + d.mailLabel + ' →';
      status.appendChild(a);
    }
  }

  function values() {
    var fd = new FormData(form);
    var o = {};
    fd.forEach(function (v, k) { o[k] = typeof v === 'string' ? v.trim() : v; });
    return o;
  }

  function mailtoLink() {
    var v = values();
    var body = [v.name, v.contact, v.method, v.area, v.time, v.message].filter(Boolean).join('\n');
    return 'mailto:' + d.mail + '?subject=' + encodeURIComponent(d.mailSubject) + '&body=' + encodeURIComponent(body);
  }

  var qs = new URLSearchParams(location.search).get('status');
  if (qs === 'ok') show('ok', d.msgSuccess);
  else if (qs === 'error') show('err', d.msgError, true);

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = values();
    if (!v.name || !v.contact || !v.area || v.consent !== 'yes') {
      show('err', d.msgInvalid);
      var first = form.querySelector(':invalid');
      if (first) first.focus();
      return;
    }
    button.disabled = true;
    var label = button.textContent;
    button.textContent = d.msgSending;
    status.className = 'form-status';
    status.textContent = '';
    fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(v),
    })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
      .then(function (res) {
        if (res && res.ok) {
          form.reset();
          show('ok', d.msgSuccess);
        } else {
          show('err', res && res.code === 'invalid' ? d.msgInvalid : d.msgError, res && res.code !== 'invalid');
        }
      })
      .catch(function () { show('err', d.msgError, true); })
      .then(function () { button.disabled = false; button.textContent = label; });
  });
})();
