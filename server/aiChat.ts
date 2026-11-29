import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { buildAiSystemPrompt } from '../src/data/aiPrompt';

type ChatMessage = { role: 'user' | 'assistant'; content: string };
type Next = () => void;

/** Local dev/preview adapter. Production must mount the handler on a real server. */
export function createAiChatHandler(apiKey: string, upstreamFetch: typeof fetch = fetch) {
  const requests = new Map<string, { count: number; until: number }>();
  return async (req: IncomingMessage, res: ServerResponse) => {
    const send = (status: number, body: object) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(body));
    };
    if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); send(405, { error: 'method_not_allowed' }); return; }
    // Browser requests must come from the same site. No public CORS access.
    if (req.headers.origin) {
      try {
        if (new URL(req.headers.origin).host !== req.headers.host) { send(403, { error: 'origin_not_allowed' }); return; }
      } catch { send(403, { error: 'origin_not_allowed' }); return; }
    }
    if (!apiKey) { send(503, { error: 'ai_not_configured' }); return; }
    if (!req.headers['content-type']?.startsWith('application/json')) { send(415, { error: 'json_required' }); return; }

    const now = Date.now();
    for (const [ip, budget] of requests) if (budget.until <= now) requests.delete(ip);
    const ip = req.socket.remoteAddress || 'local';
    const budget = requests.get(ip) || { count: 0, until: now + 60_000 };
    if (budget.count >= 10) { send(429, { error: 'rate_limited' }); return; }
    budget.count++; requests.set(ip, budget);

    let payload: { language?: unknown; messages?: unknown };
    try {
      const chunks: Buffer[] = []; let length = 0;
      for await (const chunk of req) {
        length += Buffer.byteLength(chunk);
        if (length > 24_576) { send(413, { error: 'request_too_large' }); return; }
        chunks.push(Buffer.from(chunk));
      }
      payload = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch { send(400, { error: 'invalid_request' }); return; }
    if (!payload || !['zh', 'en'].includes(String(payload.language)) || !Array.isArray(payload.messages)
      || payload.messages.length < 1 || payload.messages.length > 10
      || !payload.messages.every((message: unknown) => {
        if (!message || typeof message !== 'object') return false;
        const m = message as ChatMessage;
        return ['user', 'assistant'].includes(m.role) && typeof m.content === 'string' && m.content.trim().length > 0 && m.content.length <= 4000;
      }) || payload.messages.at(-1).role !== 'user') {
      send(400, { error: 'invalid_messages' }); return;
    }
    const language = payload.language === 'zh' ? 'zh' : 'en';
    const messages = (payload.messages as ChatMessage[]).map(({ role, content }) => ({ role, content }));
    try {
      const response = await upstreamFetch('https://api.deepseek.com/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: 'deepseek-chat', max_tokens: 700, temperature: .7,
          messages: [{ role: 'system', content: buildAiSystemPrompt(language) }, ...messages],
        }),
        signal: AbortSignal.timeout(35_000),
      });
      if (!response.ok) { send(502, { error: 'upstream_unavailable' }); return; }
      const result = await response.json();
      const content = result.choices?.[0]?.message?.content;
      if (typeof content !== 'string' || !content.trim()) { send(502, { error: 'empty_response' }); return; }
      send(200, { content });
    } catch { send(502, { error: 'upstream_unavailable' }); }
  };
}

export function aiChatPlugin(apiKey: string): Plugin {
  let base = '/';
  const handler = createAiChatHandler(apiKey);
  const middleware = (req: IncomingMessage, res: ServerResponse, next: Next) => {
    const pathname = req.url?.split('?')[0];
    if (pathname !== `${base}api/chat` && pathname !== '/api/chat') { next(); return; }
    void handler(req, res);
  };
  return {
    name: 'young-local-ai-chat',
    configResolved(config) { base = config.base; },
    configureServer(server) { server.middlewares.use(middleware); },
    configurePreviewServer(server) { server.middlewares.use(middleware); },
  };
}
