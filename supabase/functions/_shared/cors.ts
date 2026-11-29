const allowedOrigins = new Set([
  'https://graceliu15.github.io',
  'http://localhost:5173',
]);

export function corsHeaders(request: Request): Headers {
  const headers = new Headers({
    'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  });
  const origin = request.headers.get('Origin');
  if (origin && allowedOrigins.has(origin)) headers.set('Access-Control-Allow-Origin', origin);
  return headers;
}

export function preflight(request: Request): Response {
  if (!request.headers.get('Origin') || !allowedOrigins.has(request.headers.get('Origin')!)) {
    return new Response('Origin not allowed', { status: 403 });
  }
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

export function jsonResponse(request: Request, body: unknown, status = 200, extraHeaders: HeadersInit = {}): Response {
  const headers = corsHeaders(request);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  headers.set('Cache-Control', 'no-store');
  new Headers(extraHeaders).forEach((value, key) => headers.set(key, value));
  return Response.json(body, { status, headers });
}

export function originAllowed(request: Request): boolean {
  const origin = request.headers.get('Origin');
  return !origin || allowedOrigins.has(origin);
}
