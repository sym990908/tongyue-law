// Progressive enhancement: mobile nav toggle + contact form submission.
(function () {
  'use strict';

  // Mobile navigation
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? toggle.dataset.close : toggle.dataset.open;
    });
  }

  // Contact form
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

  // Result of a no-JS submission redirected back with ?status=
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
