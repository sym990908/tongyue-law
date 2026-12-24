// Single-owner Markdown blog studio (with math CAPTCHA + DeepSeek-V3.2 auto-translation) & messages manager.
(function () {
  'use strict';

  var CATEGORIES = {
    'cross-border': '涉外与侨务',
    ecommerce: '跨境电商',
    equity: '股权架构',
    family: '婚姻家事与继承',
    notes: '执业随笔',
  };

  var BANNED_ZH = [
    '中国', '中华', '全国', '最', '第一', '顶尖', '顶级', '一流', '领先', '权威',
    '首席', '金牌', '王牌', '唯一', '胜诉率', '成功率', '包赢', '保证胜诉',
    '必胜', '百分百', '100%', '国家级', '著名', '知名', '大律师',
  ];
  var BANNED_EN = [
    /\bchina\b/i, /\bchinese\b(?! *·)/i, /\bbest\b/i, /\bleading\b/i, /\btop\b/i,
    /\bno\.? ?1\b/i, /\bnumber one\b/i, /\bguarantee/i, /\bwin(ning)? rate/i,
    /\bsuccess rate\b/i, /\bfamous\b/i, /\bpremier\b/i, /\bunrivall?ed\b/i,
    /\bexpert/i, /\bnational\b/i, /\bnationwide\b/i,
  ];

  // DOM refs
  var loginView = document.getElementById('login-view');
  var studioView = document.getElementById('studio-view');
  var loginForm = document.getElementById('login-form');
  var loginPwd = document.getElementById('login-password');
  var loginChalAnswer = document.getElementById('login-challenge-answer');
  var chalQuestion = document.getElementById('challenge-question');
  var chalRefresh = document.getElementById('challenge-refresh');
  var loginBtn = document.getElementById('login-btn');
  var loginStatus = document.getElementById('login-status');
  var logoutBtn = document.getElementById('logout-btn');

  var tabBtns = Array.prototype.slice.call(document.querySelectorAll('[data-tab]'));
  var panels = {
    articles: document.getElementById('panel-articles'),
    editor: document.getElementById('panel-editor'),
    messages: document.getElementById('panel-messages'),
  };

  var newArticleBtn = document.getElementById('new-article-btn');
  var backToListBtn = document.getElementById('back-to-list-btn');
  var articlesStatus = document.getElementById('articles-status');
  var articlesList = document.getElementById('articles-list');

  var editorHeading = document.getElementById('editor-heading');
  var postForm = document.getElementById('post-form');
  var edCategory = document.getElementById('ed-category');
  var edTitle = document.getElementById('ed-title');
  var edDesc = document.getElementById('ed-desc');
  var edTags = document.getElementById('ed-tags');
  var edBody = document.getElementById('ed-body');
  var edTitleLabel = document.getElementById('ed-title-label');
  var edDescLabel = document.getElementById('ed-desc-label');
  var edTagsLabel = document.getElementById('ed-tags-label');
  var zhDot = document.getElementById('zh-dot');
  var enDot = document.getElementById('en-dot');
  var langTabs = document.getElementById('lang-tabs');
  var aiTitleBtn = document.getElementById('ai-title-btn');
  var edAutoTranslate = document.getElementById('ed-auto-translate');
  var mdWorkspace = document.getElementById('md-workspace');
  var mdPreview = document.getElementById('md-preview');
  var complianceBox = document.getElementById('compliance-box');
  var editorStatus = document.getElementById('editor-status');
  var saveDraftBtn = document.getElementById('save-draft-btn');
  var publishBtn = document.getElementById('publish-btn');
  var uploadHint = document.getElementById('upload-hint');
  var btnUploadImg = document.getElementById('btn-upload-img');
  var btnImgUrl = document.getElementById('btn-img-url');
  var btnVideoUrl = document.getElementById('btn-video-url');
  var imgFileInput = document.getElementById('img-file-input');

  var msgCountBadge = document.getElementById('msg-count-badge');
  var refreshMsgsBtn = document.getElementById('refresh-msgs-btn');
  var messagesStatus = document.getElementById('messages-status');
  var messagesList = document.getElementById('messages-list');

  var insertModal = document.getElementById('insert-modal');
  var modalForm = document.getElementById('modal-form');
  var modalTitle = document.getElementById('modal-title');
  var modalUrl = document.getElementById('modal-url');
  var modalUrlLabel = document.getElementById('modal-url-label');
  var modalText = document.getElementById('modal-text');
  var modalTextLabel = document.getElementById('modal-text-label');
  var modalHelp = document.getElementById('modal-help');
  var modalCancel = document.getElementById('modal-cancel');

  // State
  var challengeToken = '';
  var allPosts = [];
  var activeLang = 'zh';
  var editingOriginalSlug = '';
  var modalKind = 'link';
  var pollTimer = null;
  function emptyLangState() {
    return { title: '', description: '', metaDescription: '', tags: '', body: '' };
  }

  var state = {
    zh: emptyLangState(),
    en: emptyLangState(),
  };
  var editingPubDate = '';
  var savedSnapshot = '';

  function todayIso() { return new Date().toISOString().slice(0, 10); }

  function escHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(raw) {
    var s = String(raw || '').trim();
    if (!s) return '';
    if (s[0] === '/' || s[0] === '#') return s.indexOf('//') === 0 ? '' : s;
    try {
      var u = new URL(s);
      if (u.protocol === 'http:' || u.protocol === 'https:' || u.protocol === 'mailto:') return u.toString();
    } catch (_) {}
    return '';
  }

  function setChallenge(chal) {
    if (chal && chal.token && chal.question) {
      challengeToken = chal.token;
      chalQuestion.textContent = chal.question;
      loginChalAnswer.value = '';
    }
  }

  function refreshChallenge() {
    chalQuestion.textContent = '刷新中…';
    apiJson('/api/auth?_=' + Date.now())
      .then(function (res) {
        if (res.data && res.data.authenticated) showStudio();
        else if (res.data && res.data.challenge) setChallenge(res.data.challenge);
        else chalQuestion.textContent = '加载失败，请点右侧「换一题」';
      })
      .catch(function () {
        chalQuestion.textContent = '加载失败，请点右侧「换一题」';
      });
  }

  // Client-side Markdown + image + video preview renderer
  function renderVideoEmbed(rawUrl, caption) {
    var url = safeUrl(rawUrl);
    if (!url) return '';
    var cap = caption ? '<figcaption>' + escHtml(caption) + '</figcaption>' : '';
    if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url)) {
      return '<figure class="media-video"><video controls preload="metadata" playsinline src="' + escHtml(url) + '"></video>' + cap + '</figure>';
    }
    var m = url.match(/(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    if (m) {
      return '<figure class="media-video"><div class="video-frame"><iframe src="https://www.youtube-nocookie.com/embed/' + m[1] + '" allowfullscreen loading="lazy"></iframe></div>' + cap + '</figure>';
    }
    m = url.match(/bilibili\.com\/video\/(BV[0-9A-Za-z]+)/i);
    if (m) {
      return '<figure class="media-video"><div class="video-frame"><iframe src="https://player.bilibili.com/player.html?bvid=' + encodeURIComponent(m[1]) + '&high_quality=1&danmaku=0&autoplay=0" allowfullscreen scrolling="no" referrerpolicy="no-referrer" loading="lazy"></iframe></div>' + cap + '</figure>';
    }
    m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
    if (m) {
      return '<figure class="media-video"><div class="video-frame"><iframe src="https://player.vimeo.com/video/' + m[1] + '" allowfullscreen loading="lazy"></iframe></div>' + cap + '</figure>';
    }
    var host = url;
    try { host = new URL(url).hostname; } catch (_) {}
    return '<div class="video-link-card"><a href="' + escHtml(url) + '" target="_blank" rel="noopener noreferrer"><span class="video-badge">▶ VIDEO</span><span class="video-title">' + escHtml(caption || url) + '</span><span class="video-host">' + escHtml(host) + ' ↗</span></a></div>';
  }

  function renderInline(raw) {
    var codes = [];
    var s = String(raw || '').replace(/`([^`\n]+)`/g, function (_, code) {
      var id = codes.length;
      codes.push('<code>' + escHtml(code) + '</code>');
      return '\u0000CODE' + id + '\u0000';
    });
    s = escHtml(s);
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, function (_, alt, url) {
      var href = safeUrl(url);
      return href ? '<img src="' + escHtml(href) + '" alt="' + alt + '" loading="lazy" />' : alt;
    });
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, label, url) {
      var href = safeUrl(url);
      return href ? '<a href="' + escHtml(href) + '" target="_blank" rel="noopener noreferrer">' + label + '</a>' : label;
    });
    s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/__([^_\n]+)__/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
    s = s.replace(/~~([^~\n]+)~~/g, '<del>$1</del>');
    s = s.replace(/\u0000CODE(\d+)\u0000/g, function (_, idx) { return codes[Number(idx)] || ''; });
    return s;
  }

  function isVideoLine(trimmed) {
    var m = trimmed.match(/^@?\[(?:video|视频)(?::([^\]]*))?\]\(([^)\s]+)\)$/i);
    if (m) return { url: m[2], caption: (m[1] || '').trim() };
    if (/^https?:\/\/\S+$/i.test(trimmed) && /(youtube\.com\/(watch|embed|shorts)|youtu\.be\/|bilibili\.com\/video\/|vimeo\.com\/\d+|\.(mp4|webm|ogg|mov)(\?|$))/i.test(trimmed)) {
      return { url: trimmed, caption: '' };
    }
    return null;
  }

  function renderMarkdown(source) {
    var lines = String(source || '').replace(/\r\n?/g, '\n').split('\n');
    var out = [];
    var i = 0;
    while (i < lines.length) {
      var trimmed = lines[i].trim();
      if (!trimmed) { i += 1; continue; }
      if (trimmed.indexOf('```') === 0) {
        var code = [];
        i += 1;
        while (i < lines.length && lines[i].trim().indexOf('```') !== 0) { code.push(lines[i]); i += 1; }
        if (i < lines.length) i += 1;
        out.push('<pre><code>' + escHtml(code.join('\n')) + '</code></pre>');
        continue;
      }
      if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) { out.push('<hr />'); i += 1; continue; }
      var hm = trimmed.match(/^(#{1,4})\s+(.+)$/);
      if (hm) { out.push('<h' + hm[1].length + '>' + renderInline(hm[2]) + '</h' + hm[1].length + '>'); i += 1; continue; }
      var vid = isVideoLine(trimmed);
      if (vid) { out.push(renderVideoEmbed(vid.url, vid.caption)); i += 1; continue; }
      var im = trimmed.match(/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/);
      if (im) {
        var href = safeUrl(im[2]);
        if (href) {
          var cap = im[3] || im[1];
          out.push('<figure class="media-image"><img src="' + escHtml(href) + '" alt="' + escHtml(im[1]) + '" />' + (cap ? '<figcaption>' + escHtml(cap) + '</figcaption>' : '') + '</figure>');
        }
        i += 1;
        continue;
      }
      if (trimmed[0] === '>') {
        var ql = [];
        while (i < lines.length && lines[i].trim()[0] === '>') { ql.push(lines[i].trim().replace(/^>\s?/, '')); i += 1; }
        out.push('<blockquote>' + renderMarkdown(ql.join('\n')) + '</blockquote>');
        continue;
      }
      if (/^[-*+]\s+/.test(trimmed)) {
        var ul = [];
        while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) { ul.push('<li>' + renderInline(lines[i].trim().replace(/^[-*+]\s+/, '')) + '</li>'); i += 1; }
        out.push('<ul>' + ul.join('') + '</ul>');
        continue;
      }
      if (/^\d+\.\s+/.test(trimmed)) {
        var ol = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) { ol.push('<li>' + renderInline(lines[i].trim().replace(/^\d+\.\s+/, '')) + '</li>'); i += 1; }
        out.push('<ol>' + ol.join('') + '</ol>');
        continue;
      }
      var pl = [trimmed];
      i += 1;
      while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s+|```|>|[-*+]\s+|\d+\.\s+|-{3,}|\*{3,}|_{3,})/.test(lines[i].trim()) && !isVideoLine(lines[i].trim()) && !/^!\[/.test(lines[i].trim())) {
        pl.push(lines[i].trim());
        i += 1;
      }
      out.push('<p>' + renderInline(pl.join(' ')) + '</p>');
    }
    return out.join('\n');
  }

  function checkCompliance() {
    saveActiveFieldsToState();
    var issues = [];
    var checks = [
      ['中文标题', state.zh.title],
      ['中文摘要', state.zh.description],
      ['中文搜索摘要', state.zh.metaDescription],
      ['中文标签', state.zh.tags],
      ['中文正文', state.zh.body],
      ['English Title', state.en.title],
      ['English Summary', state.en.description],
      ['English Search Description', state.en.metaDescription],
      ['English Tags', state.en.tags],
      ['English Body', state.en.body],
    ];
    checks.forEach(function (pair) {
      var clean = String(pair[1] || '').replace(/https?:\/\/[^\s)>"']+/gi, ' ');
      if (!clean.trim()) return;
      BANNED_ZH.forEach(function (w) {
        if (clean.indexOf(w) !== -1) issues.push(pair[0] + ' 含禁用词“' + w + '”');
      });
      BANNED_EN.forEach(function (re) {
        var m = clean.match(re);
        if (m) issues.push(pair[0] + ' contains restricted wording “' + m[0] + '”');
      });
    });

    if (issues.length === 0) {
      complianceBox.className = 'compliance-bar ok';
      complianceBox.textContent = '✓ 合规词检查通过（未检测到国家名称宣传词、绝对化用语或胜诉率承诺）';
    } else {
      complianceBox.className = 'compliance-bar err';
      complianceBox.textContent = '⚠ 检测到 ' + issues.length + ' 处合规风险（发布将被拦截，请修改或先保存草稿）：';
      var ul = document.createElement('ul');
      issues.forEach(function (it) {
        var li = document.createElement('li');
        li.textContent = it;
        ul.appendChild(li);
      });
      complianceBox.appendChild(ul);
    }
    return issues;
  }

  function updateLangDots() {
    zhDot.textContent = state.zh.title.trim() && state.zh.body.trim() ? '●' : '○';
    enDot.textContent = state.en.title.trim() && state.en.body.trim() ? '●' : '○';
  }

  function setEnglishAvailable(show) {
    if (langTabs) langTabs.hidden = !show;
    if (!show && activeLang === 'en') loadFieldsFromState('zh');
  }

  function updateTitleButton() {
    if (!aiTitleBtn) return;
    var bodyReady = Boolean((activeLang === 'zh' ? edBody.value : state.zh.body).trim());
    aiTitleBtn.hidden = activeLang !== 'zh';
    aiTitleBtn.disabled = !bodyReady || aiTitleBtn.dataset.busy === '1';
  }

  function saveActiveFieldsToState() {
    state[activeLang] = {
      title: edTitle.value,
      description: edDesc.value,
      metaDescription: (state[activeLang] && state[activeLang].metaDescription) || '',
      tags: edTags.value,
      body: edBody.value,
    };
    updateLangDots();
    updateTitleButton();
  }

  function loadFieldsFromState(lang) {
    activeLang = lang;
    var cur = state[lang];
    edTitle.value = cur.title || '';
    edDesc.value = cur.description || '';
    edTags.value = cur.tags || '';
    edBody.value = cur.body || '';
    if (lang === 'zh') {
      edTitleLabel.textContent = '标题';
      edDescLabel.textContent = '摘要（用于首页列表与文章开头）';
      edTagsLabel.textContent = '标签（逗号分隔）';
      edTitle.placeholder = '输入文章标题，或写好正文后生成';
      edDesc.placeholder = '可留空，发布时自动生成';
      edTags.placeholder = '可留空，发布时自动生成';
    } else {
      edTitleLabel.textContent = 'English Title';
      edDescLabel.textContent = 'English Summary (for cards and article intro)';
      edTagsLabel.textContent = 'English Tags (comma-separated)';
      edTitle.placeholder = 'English title';
      edDesc.placeholder = 'English summary';
      edTags.placeholder = 'English tags';
    }
    updateTitleButton();
    Array.prototype.slice.call(document.querySelectorAll('[data-ed-lang]')).forEach(function (b) {
      b.classList.toggle('active', b.dataset.edLang === lang);
    });
    updatePreview();
  }

  function updatePreview() {
    var titleHtml = edTitle.value.trim() ? '<h1>' + escHtml(edTitle.value.trim()) + '</h1>' : '';
    mdPreview.innerHTML = titleHtml + renderMarkdown(edBody.value);
    checkCompliance();
  }

  function insertAtCursor(before, after, placeholder) {
    var start = edBody.selectionStart || 0;
    var end = edBody.selectionEnd || 0;
    var val = edBody.value;
    var selected = val.slice(start, end) || placeholder || '';
    var replacement = before + selected + (after || '');
    edBody.value = val.slice(0, start) + replacement + val.slice(end);
    edBody.focus();
    var cursor = start + before.length + selected.length;
    edBody.setSelectionRange(cursor, cursor);
    updatePreview();
  }

  function editorSnapshot() {
    saveActiveFieldsToState();
    return JSON.stringify({
      category: edCategory.value,
      autoTranslate: Boolean(edAutoTranslate.checked),
      zh: state.zh,
      en: state.en,
    });
  }

  function markEditorClean() {
    savedSnapshot = editorSnapshot();
  }

  function editorIsDirty() {
    return !panels.editor.hidden && editorSnapshot() !== savedSnapshot;
  }

  function confirmLeaveEditor() {
    if (!editorIsDirty()) return true;
    var leave = confirm('文章还有未保存的修改，确定离开吗？');
    if (leave) markEditorClean();
    return leave;
  }

  function switchTab(name) {
    tabBtns.forEach(function (b) { b.classList.toggle('active', b.dataset.tab === name); });
    Object.keys(panels).forEach(function (k) { panels[k].hidden = k !== name; });
    if (name === 'articles') loadArticles();
    if (name === 'messages') loadMessages();
  }

  function showStudio() {
    loginView.hidden = true;
    studioView.hidden = false;
    loadArticles();
    loadMessages();
  }

  function showLogin(chal) {
    stopPolling();
    studioView.hidden = true;
    loginView.hidden = false;
    loginPwd.value = '';
    loginChalAnswer.value = '';
    if (chal) setChallenge(chal);
    else refreshChallenge();
    loginPwd.focus();
  }

  function apiJson(url, opts) {
    return fetch(url, Object.assign({ credentials: 'same-origin' }, opts || {})).then(function (r) {
      return r.json().catch(function () { return { ok: false }; }).then(function (data) {
        if (r.status === 401 && url.indexOf('/api/auth') === -1) showLogin();
        return { status: r.status, data: data };
      });
    });
  }

  // Initial session & challenge fetch
  apiJson('/api/auth?_=' + Date.now())
    .then(function (res) {
      if (res.data && res.data.authenticated) showStudio();
      else if (res.data && res.data.challenge) showLogin(res.data.challenge);
      else chalQuestion.textContent = '加载失败，请点右侧「换一题」';
    })
    .catch(function () {
      chalQuestion.textContent = '加载失败，请点右侧「换一题」';
    });

  chalRefresh.addEventListener('click', refreshChallenge);

  // Login submit
  loginForm.addEventListener('submit', function (e) {
    e.preventDefault();
    loginBtn.disabled = true;
    loginStatus.className = 'form-status';
    loginStatus.textContent = '正在校验人机验证与密码…';
    apiJson('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        password: loginPwd.value,
        challengeToken: challengeToken,
        challengeAnswer: loginChalAnswer.value.trim(),
      }),
    })
      .then(function (res) {
        if (res.data && res.data.ok) {
          loginStatus.textContent = '';
          showStudio();
        } else {
          loginStatus.className = 'form-status err';
          loginStatus.textContent = (res.data && res.data.message) || '验证失败';
          if (res.data && res.data.challenge) setChallenge(res.data.challenge);
          if (res.data && res.data.code === 'invalid_password') loginPwd.value = '';
        }
      })
      .catch(function () {
        loginStatus.className = 'form-status err';
        loginStatus.textContent = '网络异常，请稍后再试。';
      })
      .then(function () { loginBtn.disabled = false; });
  });

  logoutBtn.addEventListener('click', function () {
    if (!confirmLeaveEditor()) return;
    apiJson('/api/auth', { method: 'DELETE' }).then(function (res) {
      showLogin(res.data && res.data.challenge);
    });
  });

  window.addEventListener('beforeunload', function (e) {
    if (!editorIsDirty()) return;
    e.preventDefault();
    e.returnValue = '';
  });

  tabBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (btn.dataset.tab !== 'editor' && !confirmLeaveEditor()) return;
      if (btn.dataset.tab === 'editor' && panels.editor.hidden && !editingOriginalSlug && !state.zh.title && !state.zh.body && !state.en.title) {
        openNewEditor();
      } else {
        switchTab(btn.dataset.tab);
      }
    });
  });

  // Background translation status polling
  function stopPolling() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  }

  function pollTranslationForSlug(slug) {
    stopPolling();
    var ticks = 0;
    pollTimer = setInterval(function () {
      ticks += 1;
      if (ticks > 20) { stopPolling(); return; }
      apiJson('/api/posts?admin=1').then(function (res) {
        if (!res.data || !res.data.ok) return;
        allPosts = res.data.items || [];
        renderArticlesList();
        var item = allPosts.find(function (p) { return p.slug === slug; });
        if (!item) { stopPolling(); return; }
        if (item.translationStatus === 'translating') return;
        stopPolling();
        if (editingOriginalSlug === slug && item.en && item.en.title) {
          state.en = {
            title: item.en.title || '',
            description: item.en.description || '',
            metaDescription: item.en.metaDescription || '',
            tags: Array.isArray(item.en.tags) ? item.en.tags.join(', ') : '',
            body: item.en.body || '',
          };
          updateLangDots();
          setEnglishAvailable(true);
          if (activeLang === 'en') loadFieldsFromState('en');
          markEditorClean();
        }
        if (item.translationStatus === 'done') {
          editorStatus.className = 'form-status ok';
          editorStatus.textContent = '发布完成！中英文版本均已上线：';
          appendLiveLinks(editorStatus, item, false);
        } else if (item.translationStatus === 'error' || item.translationStatus === 'review') {
          editorStatus.className = 'form-status err';
          editorStatus.textContent = '中文版已上线，但英文自动翻译提示：' + (item.translationError || '可在文章列表中重试翻译');
        }
      });
    }, 4000);
  }

  function appendLiveLinks(container, post, asDraft) {
    if (post.zh && post.zh.title) {
      var aZh = document.createElement('a');
      aZh.href = '/blog/' + post.slug + '/';
      aZh.target = '_blank';
      aZh.rel = 'noopener';
      aZh.textContent = ' ' + (asDraft ? '预览中文版' : '查看中文版') + ' → ';
      container.appendChild(aZh);
    }
    if (post.en && post.en.title) {
      var aEn = document.createElement('a');
      aEn.href = '/en/blog/' + post.slug + '/';
      aEn.target = '_blank';
      aEn.rel = 'noopener';
      aEn.textContent = ' ' + (asDraft ? 'Preview EN' : 'View EN') + ' →';
      container.appendChild(aEn);
    }
  }

  // Articles list panel
  function loadArticles() {
    articlesStatus.className = 'form-status';
    articlesStatus.textContent = '正在载入文章…';
    apiJson('/api/posts?admin=1').then(function (res) {
      if (!res.data || !res.data.ok) {
        articlesStatus.className = 'form-status err';
        articlesStatus.textContent = '载入失败。';
        return;
      }
      allPosts = res.data.items || [];
      articlesStatus.textContent = '';
      renderArticlesList();
      var translatingItem = allPosts.find(function (p) { return p.translationStatus === 'translating'; });
      if (translatingItem && !pollTimer) pollTranslationForSlug(translatingItem.slug);
    });
  }

  function retryTranslatePost(slug, btnEl) {
    btnEl.disabled = true;
    btnEl.textContent = '翻译中…';
    apiJson('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: slug }),
    })
      .then(function (res) {
        if (res.data && res.data.ok) {
          articlesStatus.className = 'form-status ok';
          articlesStatus.textContent = '英文版已由 DeepSeek-V3.2 翻译并更新上线。';
        } else {
          articlesStatus.className = 'form-status err';
          articlesStatus.textContent = (res.data && res.data.message) || '翻译失败。';
        }
        loadArticles();
      })
      .catch(function () {
        articlesStatus.className = 'form-status err';
        articlesStatus.textContent = '网络异常，翻译未能完成。';
        btnEl.disabled = false;
        btnEl.textContent = '重试翻译';
      });
  }

  function renderArticlesList() {
    articlesList.textContent = '';
    if (!allPosts.length) {
      articlesStatus.textContent = '还没有文章，点击右上角「+ 写新文章」开始写作。';
      return;
    }
    allPosts.forEach(function (post) {
      var row = document.createElement('div');
      row.className = 'admin-post-row';

      var info = document.createElement('div');
      info.className = 'admin-post-info';

      var h3 = document.createElement('h3');
      h3.textContent = (post.zh && post.zh.title) || (post.en && post.en.title) || post.slug;
      info.appendChild(h3);

      var meta = document.createElement('div');
      meta.className = 'admin-post-meta';

      var st = document.createElement('span');
      st.className = 'badge ' + (post.draft ? 'badge-warn' : 'badge-ok');
      st.textContent = post.draft ? '草稿' : '已发布';
      meta.appendChild(st);

      var cat = document.createElement('span');
      cat.textContent = CATEGORIES[post.category] || post.category;
      meta.appendChild(cat);

      if (post.translationStatus === 'translating') {
        var bTr = document.createElement('span');
        bTr.className = 'badge badge-warn';
        bTr.textContent = '英文翻译中';
        meta.appendChild(bTr);
      } else if (post.translationStatus === 'error') {
        var bErr = document.createElement('span');
        bErr.className = 'badge badge-err';
        bErr.textContent = '英文翻译失败';
        meta.appendChild(bErr);
      }

      var tags = (post.zh && Array.isArray(post.zh.tags) && post.zh.tags.length) ? post.zh.tags : ((post.en && post.en.tags) || []);
      tags.forEach(function (tag) {
        var badge = document.createElement('span');
        badge.className = 'badge';
        badge.textContent = tag;
        meta.appendChild(badge);
      });
      info.appendChild(meta);

      if (post.translationError) {
        var errNote = document.createElement('div');
        errNote.className = 'post-err-note';
        errNote.textContent = post.translationError;
        info.appendChild(errNote);
      }

      var acts = document.createElement('div');
      acts.className = 'admin-post-actions';

      if (post.zh && post.zh.title) {
        var viewZh = document.createElement('a');
        viewZh.className = 'btn btn-ghost btn-sm';
        viewZh.href = '/blog/' + post.slug + '/';
        viewZh.target = '_blank';
        viewZh.rel = 'noopener';
        viewZh.textContent = post.draft ? '预览(中)' : '查看(中)';
        acts.appendChild(viewZh);
      }
      if (post.en && post.en.title) {
        var viewEn = document.createElement('a');
        viewEn.className = 'btn btn-ghost btn-sm';
        viewEn.href = '/en/blog/' + post.slug + '/';
        viewEn.target = '_blank';
        viewEn.rel = 'noopener';
        viewEn.textContent = post.draft ? 'Preview(EN)' : 'View(EN)';
        acts.appendChild(viewEn);
      }
      if (post.zh && post.zh.title && (post.translationStatus === 'error' || !post.en || !post.en.title)) {
        var retryBtn = document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.className = 'btn btn-ghost btn-sm';
        retryBtn.textContent = post.translationStatus === 'error' ? '重试翻译' : 'AI 翻译英文';
        retryBtn.addEventListener('click', function () { retryTranslatePost(post.slug, retryBtn); });
        acts.appendChild(retryBtn);
      }

      var editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn btn-sm';
      editBtn.textContent = '编辑';
      editBtn.addEventListener('click', function () {
        if (!confirmLeaveEditor()) return;
        openEditPost(post);
      });
      acts.appendChild(editBtn);

      var delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-danger btn-sm';
      delBtn.textContent = '删除';
      delBtn.addEventListener('click', function () {
        if (!confirm('确认删除文章《' + h3.textContent + '》？删除后将立即从网站移除。')) return;
        apiJson('/api/posts?slug=' + encodeURIComponent(post.slug), { method: 'DELETE' }).then(loadArticles);
      });
      acts.appendChild(delBtn);

      row.appendChild(info);
      row.appendChild(acts);
      articlesList.appendChild(row);
    });
  }

  function openNewEditor() {
    editingOriginalSlug = '';
    editingPubDate = todayIso();
    editorHeading.textContent = '撰写新文章';
    edCategory.value = 'cross-border';
    edAutoTranslate.checked = true;
    state = {
      zh: emptyLangState(),
      en: emptyLangState(),
    };
    editorStatus.className = 'form-status';
    editorStatus.textContent = '';
    setEnglishAvailable(false);
    updateLangDots();
    loadFieldsFromState('zh');
    markEditorClean();
    switchTab('editor');
  }

  function openEditPost(post) {
    editingOriginalSlug = post.slug;
    editingPubDate = String(post.pubDate || todayIso()).slice(0, 10);
    editorHeading.textContent = '编辑文章：' + ((post.zh && post.zh.title) || post.slug);
    edCategory.value = post.category || 'notes';
    state = {
      zh: {
        title: (post.zh && post.zh.title) || '',
        description: (post.zh && post.zh.description) || '',
        metaDescription: (post.zh && post.zh.metaDescription) || '',
        tags: post.zh && Array.isArray(post.zh.tags) ? post.zh.tags.join(', ') : '',
        body: (post.zh && post.zh.body) || '',
      },
      en: {
        title: (post.en && post.en.title) || '',
        description: (post.en && post.en.description) || '',
        metaDescription: (post.en && post.en.metaDescription) || '',
        tags: post.en && Array.isArray(post.en.tags) ? post.en.tags.join(', ') : '',
        body: (post.en && post.en.body) || '',
      },
    };
    edAutoTranslate.checked = true;
    editorStatus.className = 'form-status';
    editorStatus.textContent = '';
    setEnglishAvailable(Boolean(state.en.title && state.en.body));
    updateLangDots();
    loadFieldsFromState('zh');
    markEditorClean();
    switchTab('editor');
  }

  newArticleBtn.addEventListener('click', function () {
    if (!confirmLeaveEditor()) return;
    openNewEditor();
  });
  backToListBtn.addEventListener('click', function () {
    if (!confirmLeaveEditor()) return;
    switchTab('articles');
  });

  aiTitleBtn.addEventListener('click', function () {
    saveActiveFieldsToState();
    if (!state.zh.body.trim()) {
      editorStatus.className = 'form-status err';
      editorStatus.textContent = '请先写入正文，再生成标题。';
      updateTitleButton();
      return;
    }
    aiTitleBtn.dataset.busy = '1';
    aiTitleBtn.disabled = true;
    var oldLabel = aiTitleBtn.textContent;
    aiTitleBtn.textContent = '生成中…';
    editorStatus.className = 'form-status';
    editorStatus.textContent = '正在根据正文生成标题…';
    apiJson('/api/assist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: state.zh.body, description: state.zh.description }),
    })
      .then(function (res) {
        if (res.data && res.data.ok && res.data.title) {
          state.zh.title = res.data.title;
          if (activeLang === 'zh') edTitle.value = res.data.title;
          updateLangDots();
          updatePreview();
          editorStatus.className = 'form-status ok';
          editorStatus.textContent = '标题已生成，可继续修改后发布。';
        } else {
          editorStatus.className = 'form-status err';
          editorStatus.textContent = (res.data && res.data.message) || '标题生成失败，请稍后重试。';
        }
      })
      .catch(function () {
        editorStatus.className = 'form-status err';
        editorStatus.textContent = '网络超时或异常，未能生成标题。';
      })
      .then(function () {
        aiTitleBtn.dataset.busy = '';
        aiTitleBtn.textContent = oldLabel;
        updateTitleButton();
      });
  });

  Array.prototype.slice.call(document.querySelectorAll('[data-ed-lang]')).forEach(function (btn) {
    btn.addEventListener('click', function () {
      saveActiveFieldsToState();
      loadFieldsFromState(btn.dataset.edLang);
    });
  });

  Array.prototype.slice.call(document.querySelectorAll('[data-ed-mode]')).forEach(function (btn) {
    btn.addEventListener('click', function () {
      var mode = btn.dataset.edMode;
      mdWorkspace.className = 'md-workspace mode-' + mode;
      Array.prototype.slice.call(document.querySelectorAll('[data-ed-mode]')).forEach(function (b) {
        b.classList.toggle('active', b === btn);
      });
      if (mode !== 'write') updatePreview();
    });
  });

  [edTitle, edDesc, edTags, edBody].forEach(function (el) {
    el.addEventListener('input', function () {
      updatePreview();
      updateTitleButton();
    });
  });

  Array.prototype.slice.call(document.querySelectorAll('[data-md]')).forEach(function (btn) {
    btn.addEventListener('click', function () {
      var cmd = btn.dataset.md;
      if (cmd === 'h2') insertAtCursor('\n## ', '\n', '二级标题');
      else if (cmd === 'h3') insertAtCursor('\n### ', '\n', '三级标题');
      else if (cmd === 'bold') insertAtCursor('**', '**', '加粗文字');
      else if (cmd === 'italic') insertAtCursor('*', '*', '斜体文字');
      else if (cmd === 'quote') insertAtCursor('\n> ', '\n', '引用说明');
      else if (cmd === 'ul') insertAtCursor('\n- ', '\n', '列表要点');
      else if (cmd === 'ol') insertAtCursor('\n1. ', '\n', '步骤一');
      else if (cmd === 'code') insertAtCursor('\n```\n', '\n```\n', '代码或示例文本');
      else if (cmd === 'hr') insertAtCursor('\n\n---\n\n', '', '');
      else if (cmd === 'link') openInsertModal('link');
    });
  });

  // Image upload
  function uploadImageFile(file) {
    if (!file) return;
    uploadHint.textContent = '正在上传图片：' + (file.name || 'image') + '…';
    var fd = new FormData();
    fd.append('file', file);
    fetch('/api/media', { method: 'POST', credentials: 'same-origin', body: fd })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
      .then(function (res) {
        if (res && res.ok && res.url) {
          insertAtCursor('\n![' + (res.alt || '图片') + '](' + res.url + ')\n', '', '');
          uploadHint.textContent = '图片已上传并插入正文：' + res.url;
        } else {
          uploadHint.textContent = '上传失败：' + ((res && res.message) || '请检查图片格式与大小（4 MB 内）');
        }
      })
      .catch(function () { uploadHint.textContent = '上传失败，请检查网络连接。'; });
  }

  btnUploadImg.addEventListener('click', function () { imgFileInput.click(); });
  imgFileInput.addEventListener('change', function () {
    if (imgFileInput.files && imgFileInput.files[0]) {
      uploadImageFile(imgFileInput.files[0]);
      imgFileInput.value = '';
    }
  });
  edBody.addEventListener('dragover', function (e) { e.preventDefault(); edBody.classList.add('drag-over'); });
  edBody.addEventListener('dragleave', function () { edBody.classList.remove('drag-over'); });
  edBody.addEventListener('drop', function (e) {
    e.preventDefault();
    edBody.classList.remove('drag-over');
    var file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file && file.type && file.type.indexOf('image/') === 0) uploadImageFile(file);
  });
  edBody.addEventListener('paste', function (e) {
    var items = e.clipboardData && e.clipboardData.items;
    if (!items) return;
    for (var i = 0; i < items.length; i++) {
      if (items[i].type && items[i].type.indexOf('image/') === 0) {
        e.preventDefault();
        uploadImageFile(items[i].getAsFile());
        return;
      }
    }
  });

  // Insert modal
  function openInsertModal(kind) {
    modalKind = kind;
    modalUrl.value = '';
    modalText.value = '';
    if (kind === 'image') {
      modalTitle.textContent = '插入图片链接';
      modalUrlLabel.textContent = '图片网址（https://...）';
      modalTextLabel.textContent = '图片说明（可选）';
      modalHelp.textContent = '也可直接点击「上传图片」，或拖拽/粘贴截图自动上传。';
    } else if (kind === 'video') {
      modalTitle.textContent = '插入视频链接';
      modalUrlLabel.textContent = '视频网址（支持 B站 / YouTube / Vimeo / .mp4 或任意视频链接）';
      modalTextLabel.textContent = '视频标题或说明（可选）';
      modalHelp.textContent = 'B站、YouTube、Vimeo 与 MP4 链接将自动渲染为内嵌播放器；其他平台链接渲染为跳转卡片。';
    } else {
      modalTitle.textContent = '插入网页链接';
      modalUrlLabel.textContent = '链接网址';
      modalTextLabel.textContent = '显示文字';
      modalHelp.textContent = '';
    }
    insertModal.hidden = false;
    modalUrl.focus();
  }

  btnImgUrl.addEventListener('click', function () { openInsertModal('image'); });
  btnVideoUrl.addEventListener('click', function () { openInsertModal('video'); });
  modalCancel.addEventListener('click', function () { insertModal.hidden = true; });
  insertModal.addEventListener('click', function (e) { if (e.target === insertModal) insertModal.hidden = true; });
  modalForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var u = modalUrl.value.trim();
    var t = modalText.value.trim();
    if (!u) return;
    if (modalKind === 'image') insertAtCursor('\n![' + (t || '图片说明') + '](' + u + ')\n', '', '');
    else if (modalKind === 'video') insertAtCursor('\n@[video' + (t ? ':' + t : '') + '](' + u + ')\n', '', '');
    else insertAtCursor('[' + (t || u) + '](' + u + ')', '', '');
    insertModal.hidden = true;
  });

  // Save / Publish
  function submitPost(asDraft) {
    saveActiveFieldsToState();
    var payload = {
      slug: editingOriginalSlug,
      previousSlug: editingOriginalSlug,
      category: edCategory.value,
      pubDate: editingPubDate || todayIso(),
      draft: Boolean(asDraft),
      autoTranslate: !asDraft && Boolean(edAutoTranslate.checked),
      zh: state.zh,
      en: state.en,
    };

    publishBtn.disabled = true;
    saveDraftBtn.disabled = true;
    editorStatus.className = 'form-status';
    editorStatus.textContent = asDraft ? '正在保存草稿…' : '正在检查合规并发布…';

    apiJson('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
      .then(function (res) {
        if (res.data && res.data.ok) {
          var saved = res.data.post;
          editingOriginalSlug = saved.slug;
          editorHeading.textContent = '编辑文章：' + ((saved.zh && saved.zh.title) || saved.slug);
          if (saved.zh) {
            state.zh.description = saved.zh.description || state.zh.description;
            state.zh.tags = Array.isArray(saved.zh.tags) ? saved.zh.tags.join(', ') : state.zh.tags;
            state.zh.metaDescription = saved.zh.metaDescription || state.zh.metaDescription;
            if (activeLang === 'zh') loadFieldsFromState('zh');
          }
          if (saved.pubDate) editingPubDate = String(saved.pubDate).slice(0, 10);
          markEditorClean();
          editorStatus.className = 'form-status ok';
          if (res.data.translating) {
            editorStatus.textContent = '中文版已发布！DeepSeek-V3.2 正在后台自动翻译英文版，稍后自动更新：';
            appendLiveLinks(editorStatus, saved, false);
            pollTranslationForSlug(saved.slug);
          } else {
            editorStatus.textContent = asDraft ? '草稿已保存。' : '发布成功！已立即上线：';
            appendLiveLinks(editorStatus, saved, asDraft);
          }
        } else {
          editorStatus.className = 'form-status err';
          var msg = (res.data && res.data.message) || '保存失败，请稍后重试。';
          if (res.data && Array.isArray(res.data.issues) && res.data.issues.length) {
            msg += '：' + res.data.issues.join('；');
          }
          editorStatus.textContent = msg;
        }
      })
      .catch(function () {
        editorStatus.className = 'form-status err';
        editorStatus.textContent = '网络错误，未能保存。';
      })
      .then(function () {
        publishBtn.disabled = false;
        saveDraftBtn.disabled = false;
      });
  }

  postForm.addEventListener('submit', function (e) { e.preventDefault(); submitPost(false); });
  saveDraftBtn.addEventListener('click', function () { submitPost(true); });

  // Messages panel
  var MSG_LABELS = [
    ['receivedAt', '时间'],
    ['name', '称呼'],
    ['contact', '联系方式'],
    ['method', '方式'],
    ['area', '事务类型'],
    ['time', '方便时间'],
    ['message', '简要说明'],
    ['lang', '语言'],
  ];

  function loadMessages() {
    messagesStatus.className = 'form-status';
    messagesStatus.textContent = '正在载入留言…';
    apiJson('/api/messages').then(function (res) {
      if (!res.data || !res.data.ok) {
        messagesStatus.className = 'form-status err';
        messagesStatus.textContent = '无法载入留言（请确认在 Cloudflare Pages 主站访问）。';
        return;
      }
      var items = res.data.items || [];
      msgCountBadge.textContent = items.length ? '(' + items.length + ')' : '';
      messagesList.textContent = '';
      messagesStatus.className = 'form-status ok';
      messagesStatus.textContent = '共 ' + items.length + ' 条留言';
      items.forEach(function (it) {
        var box = document.createElement('div');
        box.className = 'msg';
        var dl = document.createElement('dl');
        MSG_LABELS.forEach(function (l) {
          var dt = document.createElement('dt'); dt.textContent = l[1];
          var dd = document.createElement('dd'); dd.textContent = (it.data && it.data[l[0]]) || '—';
          dl.appendChild(dt); dl.appendChild(dd);
        });
        var del = document.createElement('button');
        del.className = 'btn btn-danger btn-sm';
        del.type = 'button';
        del.textContent = '删除';
        del.addEventListener('click', function () {
          if (!confirm('确认删除这条留言？')) return;
          apiJson('/api/messages?key=' + encodeURIComponent(it.key), { method: 'DELETE' }).then(loadMessages);
        });
        box.appendChild(dl);
        box.appendChild(del);
        messagesList.appendChild(box);
      });
    });
  }

  refreshMsgsBtn.addEventListener('click', loadMessages);
})();
