// Zero-dependency, XSS-safe Markdown renderer with TOC extraction, images, and video embeds.
// Supported video syntax:
//   @[video](https://...)   or   [video](https://...)   or   a standalone video URL line
// Recognises Bilibili, YouTube, Vimeo, direct .mp4/.webm/.mov links, and falls back to a clean card.

export function escHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeUrl(raw, { allowRelative = true } = {}) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (allowRelative && (s.startsWith('/') || s.startsWith('#') || s.startsWith('./') || s.startsWith('../'))) {
    if (s.startsWith('//')) return '';
    return s;
  }
  try {
    const u = new URL(s);
    if (u.protocol === 'http:' || u.protocol === 'https:' || u.protocol === 'mailto:') return u.toString();
  } catch {
    return '';
  }
  return '';
}

function slugifyHeading(text, seen) {
  const base =
    String(text || '')
      .toLowerCase()
      .replace(/<[^>]+>/g, '')
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .trim()
      .replace(/\s+/g, '-') || 'section';
  const count = seen.get(base) || 0;
  seen.set(base, count + 1);
  return count === 0 ? base : `${base}-${count}`;
}

export function renderVideoEmbed(rawUrl, caption = '') {
  const url = safeUrl(rawUrl, { allowRelative: true });
  if (!url) return '';
  const capHtml = caption ? `<figcaption>${escHtml(caption)}</figcaption>` : '';

  // Direct HTML5 video files
  if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url)) {
    return `<figure class="media-video"><video controls preload="metadata" playsinline src="${escHtml(url)}"></video>${capHtml}</figure>`;
  }

  // YouTube
  let m = url.match(/(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  if (m) {
    const src = `https://www.youtube-nocookie.com/embed/${m[1]}`;
    return `<figure class="media-video"><div class="video-frame"><iframe src="${src}" title="${escHtml(caption || 'Video')}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>${capHtml}</figure>`;
  }

  // Bilibili (BV or av)
  m = url.match(/bilibili\.com\/video\/(BV[0-9A-Za-z]+)/i);
  if (m) {
    const src = `https://player.bilibili.com/player.html?bvid=${encodeURIComponent(m[1])}&high_quality=1&danmaku=0&autoplay=0`;
    return `<figure class="media-video"><div class="video-frame"><iframe src="${src}" title="${escHtml(caption || 'Bilibili Video')}" loading="lazy" allowfullscreen scrolling="no" referrerpolicy="no-referrer"></iframe></div>${capHtml}</figure>`;
  }
  m = url.match(/bilibili\.com\/video\/av(\d+)/i);
  if (m) {
    const src = `https://player.bilibili.com/player.html?aid=${encodeURIComponent(m[1])}&high_quality=1&danmaku=0&autoplay=0`;
    return `<figure class="media-video"><div class="video-frame"><iframe src="${src}" title="${escHtml(caption || 'Bilibili Video')}" loading="lazy" allowfullscreen scrolling="no" referrerpolicy="no-referrer"></iframe></div>${capHtml}</figure>`;
  }

  // Vimeo
  m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (m) {
    const src = `https://player.vimeo.com/video/${m[1]}`;
    return `<figure class="media-video"><div class="video-frame"><iframe src="${src}" title="${escHtml(caption || 'Vimeo Video')}" loading="lazy" allow="fullscreen; picture-in-picture" allowfullscreen></iframe></div>${capHtml}</figure>`;
  }

  // Any other video URL (WeChat Channels, Douyin, cloud share, etc.) -> clean external card
  let host = url;
  try {
    host = new URL(url).hostname;
  } catch {
    host = url;
  }
  return `<div class="video-link-card"><a href="${escHtml(url)}" target="_blank" rel="noopener noreferrer"><span class="video-badge">▶ VIDEO</span><span class="video-title">${escHtml(caption || url)}</span><span class="video-host">${escHtml(host)} ↗</span></a></div>`;
}

function renderInline(raw) {
  // Protect inline code spans first
  const codes = [];
  let s = String(raw || '').replace(/`([^`\n]+)`/g, (_, code) => {
    const id = codes.length;
    codes.push(`<code>${escHtml(code)}</code>`);
    return `\u0000CODE${id}\u0000`;
  });

  s = escHtml(s);

  // Images: ![alt](url)
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (_, alt, url, title) => {
    const href = safeUrl(url);
    if (!href) return escHtml(alt);
    const titleAttr = title ? ` title="${title}"` : '';
    return `<img src="${escHtml(href)}" alt="${alt}"${titleAttr} loading="lazy" decoding="async" />`;
  });

  // Links: [text](url)
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (_, label, url, title) => {
    const href = safeUrl(url);
    if (!href) return label;
    const isExt = /^https?:\/\//i.test(href);
    const extra = isExt ? ' target="_blank" rel="noopener noreferrer"' : '';
    const titleAttr = title ? ` title="${title}"` : '';
    return `<a href="${escHtml(href)}"${titleAttr}${extra}>${label}</a>`;
  });

  // Bold, italic, strikethrough
  s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/__([^_\n]+)__/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
  s = s.replace(/~~([^~\n]+)~~/g, '<del>$1</del>');

  // Restore code spans
  s = s.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codes[Number(idx)] || '');
  return s;
}

function isVideoLine(trimmed) {
  // @[video](url) or @[video:caption](url) or [video](url) or [视频](url)
  let m = trimmed.match(/^@?\[(?:video|视频)(?::([^\]]*))?\]\(([^)\s]+)\)$/i);
  if (m) return { url: m[2], caption: (m[1] || '').trim() };
  // Standalone recognised video URL on its own line
  if (/^https?:\/\/\S+$/i.test(trimmed)) {
    if (/(youtube\.com\/(watch|embed|shorts)|youtu\.be\/|bilibili\.com\/video\/|vimeo\.com\/\d+|\.(mp4|webm|ogg|mov)(\?|$))/i.test(trimmed)) {
      return { url: trimmed, caption: '' };
    }
  }
  return null;
}

function isImageOnlyLine(trimmed) {
  const m = trimmed.match(/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/);
  if (!m) return null;
  return { alt: m[1], url: m[2], title: m[3] || '' };
}

export function renderMarkdown(source) {
  const lines = String(source || '').replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  const headings = [];
  const seenSlugs = new Map();

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    const fence = trimmed.match(/^```([A-Za-z0-9_-]*)/);
    if (fence) {
      const langClass = fence[1] ? ` class="language-${escHtml(fence[1])}"` : '';
      const codeLines = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      out.push(`<pre><code${langClass}>${escHtml(codeLines.join('\n'))}</code></pre>`);
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      out.push('<hr />');
      i += 1;
      continue;
    }

    // Heading (# to ####)
    const hm = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (hm) {
      const depth = hm[1].length;
      const text = hm[2].replace(/\s+#+\s*$/, '').trim();
      const slug = slugifyHeading(text, seenSlugs);
      if (depth === 2 || depth === 3) headings.push({ depth, slug, text });
      out.push(`<h${depth} id="${escHtml(slug)}">${renderInline(text)}</h${depth}>`);
      i += 1;
      continue;
    }

    // Video embed line
    const vid = isVideoLine(trimmed);
    if (vid) {
      out.push(renderVideoEmbed(vid.url, vid.caption));
      i += 1;
      continue;
    }

    // Standalone image line -> figure with optional caption
    const img = isImageOnlyLine(trimmed);
    if (img) {
      const href = safeUrl(img.url);
      if (href) {
        const cap = img.title || img.alt;
        out.push(
          `<figure class="media-image"><img src="${escHtml(href)}" alt="${escHtml(img.alt)}" loading="lazy" decoding="async" />${
            cap ? `<figcaption>${escHtml(cap)}</figcaption>` : ''
          }</figure>`
        );
      }
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const qLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      const inner = renderMarkdown(qLines.join('\n')).html;
      out.push(`<blockquote>${inner}</blockquote>`);
      continue;
    }

    // Markdown table
    if (trimmed.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) {
      const parseRow = (row) =>
        row
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
      const headers = parseRow(lines[i]);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().includes('|')) {
        rows.push(parseRow(lines[i]));
        i += 1;
      }
      out.push(
        `<table><thead><tr>${headers.map((h) => `<th>${renderInline(h)}</th>`).join('')}</tr></thead><tbody>${rows
          .map((r) => `<tr>${r.map((c) => `<td>${renderInline(c)}</td>`).join('')}</tr>`)
          .join('')}</tbody></table>`
      );
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(`<li>${renderInline(lines[i].trim().replace(/^[-*+]\s+/, ''))}</li>`);
        i += 1;
      }
      out.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(`<li>${renderInline(lines[i].trim().replace(/^\d+\.\s+/, ''))}</li>`);
        i += 1;
      }
      out.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    // Paragraph (join consecutive plain lines)
    const pLines = [trimmed];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4}\s+|```|>|[-*+]\s+|\d+\.\s+|-{3,}|\*{3,}|_{3,})/.test(lines[i].trim()) &&
      !isVideoLine(lines[i].trim()) &&
      !isImageOnlyLine(lines[i].trim())
    ) {
      pLines.push(lines[i].trim());
      i += 1;
    }
    out.push(`<p>${renderInline(pLines.join(' '))}</p>`);
  }

  return { html: out.join('\n'), headings };
}
