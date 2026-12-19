/**
 * VibeGen — Cloudflare Pages Function
 * Proxies requests to the Anthropic Messages API using the user's own API key.
 * The key is sent per-request over HTTPS and never persisted server-side.
 *
 * Superadmin: if apiKey matches env.SUPERADMIN_TOKEN, uses env.ANTHROPIC_API_KEY instead.
 */

const DEFAULT_MODEL = 'claude-sonnet-5-5';
const DEFAULT_MAX_TOKENS = 16384;
const MIN_MAX_TOKENS = 1024;
const MAX_MAX_TOKENS = 32768;
const UPSTREAM_TIMEOUT_MS = 120000;

// Verified Dec 2026 Anthropic Claude API models + legacy compatibility IDs
const ALLOWED_MODELS = new Set([
  'claude-sonnet-5-5',
  'claude-opus-5-5',
  'claude-haiku-5-5',
  'claude-fable-5-2',
  // Legacy compatibility
  'claude-sonnet-5',
  'claude-opus-5',
  'claude-opus-4-8',
  'claude-sonnet-4-6',
  'claude-opus-4-6',
  'claude-haiku-4-5-20251001',
]);

const BASE_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...BASE_HEADERS,
    },
  });
}

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: { message: 'Invalid JSON request body' } }, 400);
    }

    const { model, apiKey, messages, system, stream, maxTokens } = body || {};

    if (!apiKey || typeof apiKey !== 'string' || !apiKey.trim()) {
      return jsonResponse({ error: { message: 'API key is required' } }, 400);
    }

    if (!Array.isArray(messages) || messages.length === 0) {
      return jsonResponse({ error: { message: 'Messages are required' } }, 400);
    }

    const selectedModel = (typeof model === 'string' && model.trim()) ? model.trim() : DEFAULT_MODEL;
    if (!ALLOWED_MODELS.has(selectedModel)) {
      return jsonResponse(
        { error: { message: `Unsupported model: ${selectedModel}. Choose a supported Claude model.` } },
        400
      );
    }

    // Superadmin: use server-side key if token matches
    const trimmedKey = apiKey.trim();
    const resolvedKey = (env.SUPERADMIN_TOKEN && trimmedKey === env.SUPERADMIN_TOKEN)
      ? env.ANTHROPIC_API_KEY
      : trimmedKey;

    if (!resolvedKey) {
      return jsonResponse({ error: { message: 'Invalid key' } }, 401);
    }

    const clampedMaxTokens = Number.isFinite(Number(maxTokens))
      ? Math.min(MAX_MAX_TOKENS, Math.max(MIN_MAX_TOKENS, Math.floor(Number(maxTokens))))
      : DEFAULT_MAX_TOKENS;

    const wantStream = Boolean(stream);
    const upstreamPayload = {
      model: selectedModel,
      max_tokens: clampedMaxTokens,
      messages,
      ...(typeof system === 'string' && system.trim() ? { system } : {}),
      ...(wantStream ? { stream: true } : {}),
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

    let anthropicRes;
    try {
      anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': resolvedKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify(upstreamPayload),
        signal: controller.signal,
      });
    } catch (fetchErr) {
      clearTimeout(timeoutId);
      if (fetchErr && fetchErr.name === 'AbortError') {
        return jsonResponse(
          { error: { message: 'AI request timed out. Try a faster model or simpler prompt.' } },
          504
        );
      }
      throw fetchErr;
    }

    // Pass through SSE stream when requested and upstream succeeded
    if (wantStream && anthropicRes.ok && anthropicRes.body) {
      clearTimeout(timeoutId);
      return new Response(anthropicRes.body, {
        status: anthropicRes.status,
        headers: {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
          ...BASE_HEADERS,
        },
      });
    }

    clearTimeout(timeoutId);

    // Safely parse — guard against empty/non-JSON responses
    const text = await anthropicRes.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      return jsonResponse(
        { error: { message: `Unexpected response from AI (status ${anthropicRes.status}). Try again.` } },
        502
      );
    }

    return jsonResponse(data, anthropicRes.status);
  } catch (err) {
    return jsonResponse({ error: { message: err?.message || 'Internal server error' } }, 500);
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: BASE_HEADERS,
  });
}
