// Automatic Chinese -> English blog translation via SiliconFlow (deepseek-ai/DeepSeek-V3.2).
// Owner-only helper: never exposed to public visitors and never generates legal advice.
import { auditPostCompliance } from './compliance.js';

const DEFAULT_API_URL = 'https://api.siliconflow.cn/v1/chat/completions';
const DEFAULT_MODEL = 'deepseek-ai/DeepSeek-V3.2';

const SYSTEM_PROMPT = `You are a professional legal translator for a lawyer's personal bilingual blog (Tong Yue, Zhejiang Jindao Law Firm).
Translate the provided Chinese blog article JSON into clear, restrained, natural international/British legal English.

STRICT RULES:
1. Return ONLY a valid JSON object with exact keys:
   {"title": string, "description": string, "metaDescription": string, "tags": string[], "body": string}
2. Preserve ALL Markdown structure faithfully: headings (##, ###), bullet/numbered lists, blockquotes, tables, bold/italic, code blocks, links, images (![alt](url)), and video embeds (@[video:caption](url)).
   - Translate alt text / video captions into English, but NEVER modify any URL or /api/media/... path.
3. Translate tags into concise lowercase kebab-case English tags (e.g. "cross-border-litigation", "apostille").
4. COMPLIANCE RED LINES (mandatory — do NOT include any of these words in the English output):
   - NEVER use the words "China" or "Chinese" (use "Mandarin" for the language, "mainland", "domestic", "local", or "overseas diaspora" as appropriate).
   - NEVER use superlatives, rankings, or outcome promises: "best", "leading", "top", "No. 1", "number one", "expert", "famous", "premier", "unrivalled", "national", "nationwide", "guarantee", "win rate", "success rate".
5. Keep the tone objective, calm, and informative. Do not add disclaimers (the website template adds them automatically).
6. metaDescription is the short search-result snippet. Keep it under 160 English characters. If the Chinese metaDescription is empty, write a concise English snippet from the description.`;

function extractJsonObject(text) {
  const raw = String(text || '').trim();
  if (!raw) throw new Error('模型返回空内容');
  try {
    return JSON.parse(raw);
  } catch {
    const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced) return JSON.parse(fenced[1].trim());
    const start = raw.indexOf('{');
    const end = raw.lastIndexOf('}');
    if (start !== -1 && end > start) return JSON.parse(raw.slice(start, end + 1));
    throw new Error('模型输出格式解析失败');
  }
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function callSiliconFlow(env, messages, timeoutMs = 55000) {
  const apiKey = env?.SILICONFLOW_API_KEY;
  if (!apiKey) {
    throw new Error('未配置 SILICONFLOW_API_KEY（请在 Cloudflare Pages 环境变量中设置）');
  }
  const url = env?.SILICONFLOW_API_URL || DEFAULT_API_URL;
  const model = env?.SILICONFLOW_MODEL || DEFAULT_MODEL;

  const delays = [0, 2500, 5000];
  let lastErr = null;

  for (let attempt = 0; attempt < delays.length; attempt++) {
    if (delays[attempt] > 0) await wait(delays[attempt]);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages,
        }),
        signal: controller.signal,
      });

      const text = await res.text();
      if (!res.ok) {
        if ((res.status === 429 || res.status >= 500) && attempt < delays.length - 1) {
          lastErr = new Error(`HTTP ${res.status}`);
          continue;
        }
        let detail = '';
        try {
          const parsed = JSON.parse(text);
          detail = parsed?.message || parsed?.error?.message || '';
        } catch {
          detail = text.slice(0, 160);
        }
        if (res.status === 402) {
          throw new Error('硅基流动账户余额不足 (HTTP 402)，充值后可点击「重新翻译」生成英文版');
        }
        if (res.status === 401) {
          throw new Error('硅基流动 API 密钥无效或已过期 (HTTP 401)');
        }
        if (res.status === 429) {
          throw new Error(`硅基流动接口频率受限 (HTTP 429${detail ? ': ' + detail : ''})，请稍后点击「重新翻译」`);
        }
        throw new Error(`硅基流动翻译请求失败 (HTTP ${res.status}${detail ? ': ' + detail : ''})`);
      }

      const data = JSON.parse(text);
      const content = data?.choices?.[0]?.message?.content;
      if (!content) throw new Error('翻译模型未返回有效文本');
      return extractJsonObject(content);
    } catch (err) {
      if (err?.name === 'AbortError') {
        lastErr = new Error('翻译请求超时，请稍后重试');
      } else {
        lastErr = err;
      }
      if (attempt >= delays.length - 1) throw lastErr;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr || new Error('翻译失败');
}

function normalizeTranslated(obj) {
  const tags = Array.isArray(obj?.tags)
    ? [...new Set(obj.tags.map((s) => String(s || '').trim().toLowerCase().replace(/\s+/g, '-')).filter(Boolean))].slice(0, 10)
    : [];
  return {
    title: String(obj?.title || '').trim().slice(0, 180),
    description: String(obj?.description || '').trim().slice(0, 400),
    metaDescription: String(obj?.metaDescription || '').trim().slice(0, 165),
    tags,
    body: String(obj?.body || '').replace(/\r\n?/g, '\n').trim().slice(0, 200000),
  };
}

export async function translateZhToEn(zh, env) {
  const input = {
    title: String(zh?.title || '').trim(),
    description: String(zh?.description || '').trim(),
    metaDescription: String(zh?.metaDescription || '').trim(),
    tags: Array.isArray(zh?.tags) ? zh.tags : [],
    body: String(zh?.body || '').trim(),
  };
  if (!input.title || !input.body) {
    throw new Error('请先填写中文标题和中文正文后再翻译');
  }

  let translated = normalizeTranslated(
    await callSiliconFlow(env, [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: JSON.stringify(input) },
    ])
  );

  // Automatic single-pass compliance polish if the model accidentally emitted a restricted English term
  const issues = auditPostCompliance({ en: translated });
  if (issues.length > 0) {
    translated = normalizeTranslated(
      await callSiliconFlow(env, [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content:
            `Rewrite ONLY the restricted terms in this JSON so none of these compliance issues remain, keeping all Markdown and URLs identical.\nIssues:\n- ${issues.join('\n- ')}\n\nJSON:\n${JSON.stringify(translated)}`,
        },
      ])
    );
  }

  const remaining = auditPostCompliance({ en: translated });
  if (!translated.title || !translated.body) {
    throw new Error('英文译文不完整，请重试');
  }
  return { en: translated, complianceIssues: remaining };
}
