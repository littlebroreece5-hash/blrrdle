type GuardOptions = {
  methods: string[];
  maxBodyBytes?: number;
  burst?: number;
  refillPerSecond?: number;
  maxConcurrent?: number;
};
type Handler = (request: Request, body: Record<string, unknown>) => Response | Promise<Response>;

class InputError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

async function readJson(request: Request, maxBytes: number): Promise<Record<string, unknown>> {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') ?? '')) {
    throw new InputError(415, 'Use application/json.');
  }
  const declared = request.headers.get('content-length');
  if (declared !== null && (!/^\d+$/.test(declared) || Number(declared) > maxBytes)) {
    throw new InputError(413, 'Request body is too large.');
  }
  if (!request.body) throw new InputError(400, 'A JSON object is required.');
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  let expired = false;
  const timeout = setTimeout(() => {
    expired = true;
    void reader.cancel().catch(() => {});
  }, 5000);
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (expired) throw new InputError(408, 'Request body timed out.');
      if (done) break;
      length += value.byteLength;
      if (length > maxBytes) {
        void reader.cancel().catch(() => {});
        throw new InputError(413, 'Request body is too large.');
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    let body;
    try { body = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); }
    catch { throw new InputError(400, 'Invalid JSON.'); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new InputError(400, 'A JSON object is required.');
    }
    return body;
  } finally {
    clearTimeout(timeout);
    reader.releaseLock();
  }
}

// Supplemental overload protection per running isolate, not a distributed/IP rate limiter.
// Network-level DDoS mitigation and a shared edge rate limiter remain necessary.
export function withRequestGuard(handler: Handler, options: GuardOptions) {
  const capacity = options.burst ?? 300;
  const refill = options.refillPerSecond ?? 30;
  const maxConcurrent = options.maxConcurrent ?? 24;
  let tokens = capacity;
  let updatedAt = performance.now();
  let active = 0;
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': [...options.methods, 'OPTIONS'].join(', '),
    'Access-Control-Expose-Headers': 'Retry-After',
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  };
  const reject = (status: number, error: string) => new Response(JSON.stringify({ error }), {
    status,
    headers: { ...headers, ...(status === 429 ? { 'Retry-After': '2' } : {}) },
  });

  return async (request: Request): Promise<Response> => {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (!options.methods.includes(request.method)) return reject(405, 'Method not allowed.');
    if (request.url.length > 2048) return reject(414, 'Request URL is too long.');

    const now = performance.now();
    tokens = Math.min(capacity, tokens + Math.max(0, now - updatedAt) * refill / 1000);
    updatedAt = now;
    if (tokens < 1 || active >= maxConcurrent) return reject(429, 'Too many requests. Please try again shortly.');
    tokens -= 1;
    active += 1;
    try {
      const body = request.method === 'POST' ? await readJson(request, options.maxBodyBytes ?? 4096) : {};
      const response = await handler(request, body);
      const responseHeaders = new Headers(response.headers);
      responseHeaders.set('Cache-Control', 'no-store');
      responseHeaders.set('X-Content-Type-Options', 'nosniff');
      responseHeaders.set('Referrer-Policy', 'no-referrer');
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: responseHeaders,
      });
    } catch (error) {
      if (error instanceof InputError) return reject(error.status, error.message);
      return reject(500, 'Unable to process this request.');
    } finally {
      active -= 1;
    }
  };
}
