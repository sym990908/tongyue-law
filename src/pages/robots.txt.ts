import type { APIContext } from 'astro';
import { canonicalAbsoluteUrl, isMirrorBuild, withBase } from '../utils/blog';

const AI_AGENTS = [
  'GPTBot',
  'ChatGPT-User',
  'OAI-SearchBot',
  'Google-Extended',
  'Googlebot',
  'Bingbot',
  'PerplexityBot',
  'ClaudeBot',
  'anthropic-ai',
  'Applebot-Extended',
  'Bytespider',
];

const BLOCKED_AGENTS = ['CCBot'];

export function GET(context: APIContext) {
  if (isMirrorBuild()) {
    // Allow search crawlers to see canonical tags and the client-side redirect to the primary host.
    const body = [
      'User-agent: *',
      'Allow: /',
      `Disallow: ${withBase('/admin/')}`,
      `Disallow: ${withBase('/api/')}`,
      '',
      'User-agent: Bytespider',
      'Allow: /',
      `Disallow: ${withBase('/admin/')}`,
      `Disallow: ${withBase('/api/')}`,
      '',
      ...BLOCKED_AGENTS.flatMap((agent) => [`User-agent: ${agent}`, 'Disallow: /', '']),
      'Sitemap: https://tongyue-law.pages.dev/sitemap.xml',
      '',
    ].join('\n');
    return new Response(body, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  const sitemap = canonicalAbsoluteUrl(withBase('/sitemap.xml'), context.site);
  const llms = canonicalAbsoluteUrl(withBase('/llms.txt'), context.site);
  const allowMedia = `Allow: ${withBase('/api/media/')}`;
  const blocks = [
    'User-agent: *',
    'Allow: /',
    allowMedia,
    `Disallow: ${withBase('/admin/')}`,
    `Disallow: ${withBase('/api/')}`,
    '',
    ...AI_AGENTS.flatMap((agent) => [
      `User-agent: ${agent}`,
      'Allow: /',
      allowMedia,
      `Disallow: ${withBase('/admin/')}`,
      `Disallow: ${withBase('/api/')}`,
      '',
    ]),
    ...BLOCKED_AGENTS.flatMap((agent) => [`User-agent: ${agent}`, 'Disallow: /', '']),
    `Sitemap: ${sitemap}`,
    `LLMs-Txt: ${llms}`,
    '',
  ];

  return new Response(blocks.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
