// POST /api/media — upload an image (PNG/JPEG/WebP/GIF/AVIF, <= 4 MB) into Cloudflare KV.
// Returns { ok: true, id, url: '/api/media/<id>' } for inserting directly into Markdown.
import { isAuthorized, json } from '../_lib/auth.js';

const ALLOWED_TYPES = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
  ['image/gif', 'gif'],
  ['image/avif', 'avif'],
]);
const MAX_BYTES = 4 * 1024 * 1024; // 4 MB

export async function onRequestPost({ request, env }) {
  if (!(await isAuthorized(request, env))) return json({ ok: false, code: 'unauthorized' }, 401);
  if (!env.MESSAGES) return json({ ok: false, code: 'storage_unavailable' }, 503);

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return json({ ok: false, code: 'bad_request', message: '请使用表单上传图片文件。' }, 400);
  }

  const file = formData.get('file');
  if (!file || typeof file === 'string') {
    return json({ ok: false, code: 'missing_file', message: '未检测到上传的图片文件。' }, 400);
  }

  const ext = ALLOWED_TYPES.get(file.type);
  if (!ext) {
    return json({ ok: false, code: 'unsupported_type', message: '仅支持 JPG / PNG / WebP / GIF / AVIF 图片格式。' }, 415);
  }

  const bytes = await file.arrayBuffer();
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_BYTES) {
    return json({ ok: false, code: 'too_large', message: '单张图片大小需在 4 MB 以内。' }, 413);
  }

  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const id = `${stamp}-${crypto.randomUUID().slice(0, 12)}.${ext}`;
  const safeName = String(file.name || 'image').replace(/[^\p{L}\p{N}._-]+/gu, '-').slice(0, 80);

  await env.MESSAGES.put(`media:${id}`, bytes, {
    metadata: {
      contentType: file.type,
      filename: safeName,
      size: bytes.byteLength,
      uploadedAt: new Date().toISOString(),
    },
  });

  return json({
    ok: true,
    id,
    url: `/api/media/${id}`,
    alt: safeName.replace(/\.[^.]+$/, ''),
  });
}
