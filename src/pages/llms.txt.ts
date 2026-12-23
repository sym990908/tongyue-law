import type { APIContext } from 'astro';
import { buildLlmsTxt } from '../utils/llms';

export async function GET(context: APIContext) {
  const body = await buildLlmsTxt(context.site, false);
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
