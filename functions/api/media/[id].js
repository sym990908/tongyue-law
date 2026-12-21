// GET /api/media/:id — serves uploaded images stored in Cloudflare KV.
export async function onRequestGet({ params, env }) {
  const id = String(params?.id || '').trim();
  if (!id || !/^[A-Za-z0-9._-]+$/.test(id) || !env.MESSAGES) {
    return new Response('Not Found', { status: 404 });
  }

  const res = await env.MESSAGES.getWithMetadata(`media:${id}`, 'arrayBuffer');
  if (!res || !res.value) {
    return new Response('Not Found', { status: 404 });
  }

  const contentType = res.metadata?.contentType || 'application/octet-stream';
  return new Response(res.value, {
    status: 200,
    headers: {
      'content-type': contentType,
      'cache-control': 'public, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
    },
  });
}
