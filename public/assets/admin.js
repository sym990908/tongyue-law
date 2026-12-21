// Minimal message viewer for the lawyer. Token is kept only in sessionStorage.
(function () {
  'use strict';
  var form = document.getElementById('admin-form');
  var input = document.getElementById('a-token');
  var status = document.getElementById('admin-status');
  var list = document.getElementById('admin-list');
  var LABELS = [['receivedAt', '时间 Time'], ['name', '称呼 Name'], ['contact', '联系方式 Contact'], ['method', '方式 Method'], ['area', '类型 Area'], ['time', '时段 When'], ['message', '说明 Message'], ['lang', '语言 Lang']];
  input.value = sessionStorage.getItem('tok') || '';

  function api(method, query) {
    return fetch('/api/messages' + (query || ''), { method: method, headers: { Authorization: 'Bearer ' + input.value } });
  }

  function render(items) {
    list.textContent = '';
    status.className = 'form-status ok';
    status.textContent = '共 ' + items.length + ' 条 / ' + items.length + ' message(s)';
    items.forEach(function (it) {
      var box = document.createElement('div');
      box.className = 'msg';
      var dl = document.createElement('dl');
      LABELS.forEach(function (l) {
        var dt = document.createElement('dt'); dt.textContent = l[1];
        var dd = document.createElement('dd'); dd.textContent = it.data[l[0]] || '—';
        dl.appendChild(dt); dl.appendChild(dd);
      });
      var del = document.createElement('button');
      del.className = 'btn btn-ghost';
      del.type = 'button';
      del.textContent = '删除 / Delete';
      del.addEventListener('click', function () {
        if (!confirm('确认删除？/ Delete this message?')) return;
        api('DELETE', '?key=' + encodeURIComponent(it.key)).then(load);
      });
      box.appendChild(dl);
      box.appendChild(del);
      list.appendChild(box);
    });
  }

  function load() {
    status.className = 'form-status';
    status.textContent = '…';
    api('GET')
      .then(function (r) {
        if (r.status === 401) throw new Error('令牌无效 / Invalid token');
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (res) { render(res.items || []); })
      .catch(function (e) { status.className = 'form-status err'; status.textContent = e.message; list.textContent = ''; });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    sessionStorage.setItem('tok', input.value);
    load();
  });
})();
