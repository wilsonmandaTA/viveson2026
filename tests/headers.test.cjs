const {test} = require('node:test');
const assert = require('node:assert/strict');

test('proxy adds strict headers and preserves origin content, MIME and CSP', async () => {
  const {handleRequest} = await import('../infra/security-headers/worker.mjs');
  const request = new Request('https://viveson.in/contact.html?test=1');
  let called = 0;
  const response = await handleRequest(request, async (input, options) => {
    assert.equal(input, request);
    assert.equal(options.redirect, 'manual');
    called++;
    return new Response('<h1>Contact</h1>', {status: 200, headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'max-age=600',
      'Content-Security-Policy': "default-src 'self'; frame-ancestors https://example.invalid"
    }});
  });
  assert.equal(called, 1);
  assert.equal(await response.text(), '<h1>Contact</h1>');
  assert.equal(response.headers.get('content-type'), 'text/html; charset=utf-8');
  assert.equal(response.headers.get('cache-control'), 'max-age=600');
  assert.equal(response.headers.get('strict-transport-security'), 'max-age=31536000');
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('x-frame-options'), 'DENY');
  assert.equal(response.headers.get('content-security-policy'), "default-src 'self'; frame-ancestors 'none'");
});

test('proxy redirects HTTP and rejects other hosts without an upstream request', async () => {
  const {handleRequest} = await import('../infra/security-headers/worker.mjs');
  const neverFetch = () => { throw Error('Unexpected upstream request'); };
  const redirect = await handleRequest(new Request('http://viveson.in/about.html?q=1'), neverFetch);
  assert.equal(redirect.status, 308);
  assert.equal(redirect.headers.get('location'), 'https://viveson.in/about.html?q=1');
  assert.equal((await handleRequest(new Request('https://other.invalid/'), neverFetch)).status, 404);
});

test('proxy preserves redirects, error status and empty 304 responses', async () => {
  const {addSecurityHeaders} = await import('../infra/security-headers/worker.mjs');
  for (const status of [301, 304, 404, 500]) {
    const response = addSecurityHeaders(new Response(null, {status, headers: {Location: '/index.html'}}));
    assert.equal(response.status, status);
    assert.equal(response.headers.get('location'), '/index.html');
    assert.equal(response.headers.get('x-frame-options'), 'DENY');
    assert.equal(await response.text(), '');
  }
});
