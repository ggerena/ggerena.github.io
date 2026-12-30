import { FALLBACK_URL, TARGETS, TELEMETRY_ENDPOINT } from './_targets.js';

const SLUG_RE = /^[a-z0-9-]{1,64}$/;
const TOKEN_RE = /^[a-z0-9._-]+$/i;
const REF_RE = /^[a-z0-9.-]{1,64}$/;
const BOT_UA_RE = /(?:googlebot|bingbot|twitterbot|discordbot|telegrambot|slackbot|facebookexternalhit|facebot|linkedinbot|applebot|duckduckbot|yandexbot|baiduspider|ahrefsbot|semrushbot|mj12bot|petalbot|bytespider|gptbot|claudebot|ccbot|oai-searchbot|perplexitybot|amazonbot|redditbot|pinterestbot|skypeuripreview|whatsapp|embedly|iframely|vkshare|w3c_validator|feedly|headlesschrome|playwright|puppeteer|curl\/|wget\/|python-requests|go-http-client|libwww-perl|okhttp\/|crawler|spider|slurp|preview)/i;

function securityHeaders(location) {
  return {
    Location: location,
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
    'X-Robots-Tag': 'noindex, nofollow',
    'X-Content-Type-Options': 'nosniff'
  };
}

function randomSid() {
  try {
    const n = crypto.getRandomValues(new Uint32Array(1))[0];
    return 'go_' + n.toString(36).padStart(8, '0').slice(0, 8);
  } catch {
    return 'go_' + Math.random().toString(36).slice(2, 10);
  }
}

function cleanToken(value, max) {
  if (typeof value !== 'string') return null;
  const s = value.trim();
  if (!s || s.length > max || !TOKEN_RE.test(s)) return null;
  return s;
}

function referrerHost(header) {
  if (!header) return null;
  try {
    const host = new URL(header).hostname.toLowerCase().replace(/\.$/, '');
    return REF_RE.test(host) ? host : null;
  } catch {
    return null;
  }
}

function acceptLang(header) {
  if (!header) return null;
  const tag = header.split(',')[0].split(';')[0].trim().toLowerCase();
  if (!tag || tag.length > 16 || !/^[a-z]{2,3}(-[a-z0-9]{2,8})*$/.test(tag)) return null;
  return tag;
}

async function sendTelemetry(payload) {
  try {
    await fetch(TELEMETRY_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch {
    // La redirección nunca depende de la telemetría.
  }
}

function buildPayload(request, url, target, slug) {
  const q = url.searchParams;
  const meta = {
    host: url.hostname.toLowerCase(),
    slug,
    dest: target.dest
  };
  const ref = referrerHost(request.headers.get('Referer'));
  if (ref) meta.ref = ref;
  const utm = cleanToken(q.get('r'), 32);
  if (utm) meta.utm = utm;
  const camp = cleanToken(q.get('c'), 48);
  if (camp) meta.camp = camp;
  if (q.get('dev') === '1') meta.dev = 1;

  const ua = request.headers.get('User-Agent') || '';
  const lang = acceptLang(request.headers.get('Accept-Language'));
  const payload = {
    game: target.game,
    event: 'go_click',
    sid: randomSid(),
    device: /Mobi|Android|iPhone|iPad/i.test(ua) ? 'mobile' : 'desktop',
    meta
  };
  if (lang) payload.lang = lang;
  return payload;
}

export async function onRequest(context) {
  const { request, params } = context;
  const method = request.method.toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    return new Response('Method Not Allowed', {
      status: 405,
      headers: {
        Allow: 'GET, HEAD',
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex, nofollow'
      }
    });
  }

  const url = new URL(request.url);
  const rawSlug = String(params?.slug || '').toLowerCase().replace(/\/+$/, '');

  // Conserva el flujo antiguo en /go/index.html?g=...&to=...
  if (rawSlug === 'index.html') {
    return new Response(null, { status: 302, headers: securityHeaders('/go/' + url.search) });
  }

  const target = SLUG_RE.test(rawSlug) && Object.hasOwn(TARGETS, rawSlug) ? TARGETS[rawSlug] : null;
  if (!target) {
    return new Response(null, { status: 302, headers: securityHeaders(FALLBACK_URL) });
  }

  if (method === 'GET' && !BOT_UA_RE.test(request.headers.get('User-Agent'))) {
    const job = sendTelemetry(buildPayload(request, url, target, rawSlug));
    context.waitUntil?.(job);
  }

  return new Response(null, { status: 302, headers: securityHeaders(target.url) });
}
