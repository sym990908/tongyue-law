import { buildLlmsTxt } from './_lib/llms.js';

export async function onRequestGet({ env, next }) {
  if (!env?.MESSAGES) return next();
  const body = await buildLlmsTxt(env, false);
  return new Response(body, {
    status: 200,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'public, max-age=300',
    },
  });
}
