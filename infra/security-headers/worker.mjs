// Deploy as a Cloudflare Worker ROUTE in front of the existing GitHub Pages origin.
// This file is not executed by GitHub Pages.
export function addSecurityHeaders(upstream) {
  const response = new Response(upstream.body, upstream);
  response.headers.set('Strict-Transport-Security', 'max-age=31536000');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  // Preserve upstream CSP restrictions while making framing explicitly forbidden.
  const directives = (response.headers.get('Content-Security-Policy') || '')
    .split(';').filter(value => value.trim() && !/^\s*frame-ancestors(?:\s|$)/i.test(value));
  directives.push("frame-ancestors 'none'");
  response.headers.set('Content-Security-Policy', directives.join('; '));
  return response;
}

export async function handleRequest(request, fetchUpstream = fetch) {
  const url = new URL(request.url);
  if (url.hostname !== 'viveson.in') return new Response('Not found', {status: 404});
  if (url.protocol !== 'https:') {
    url.protocol = 'https:';
    return Response.redirect(url.toString(), 308);
  }
  // With a Worker route, fetch(request) reaches the origin from the zone's DNS.
  // Do not use a Worker Custom Domain, which would replace that origin mapping.
  const upstream = await fetchUpstream(request, {redirect: 'manual'});
  return addSecurityHeaders(upstream);
}

export default {fetch: request => handleRequest(request)};
