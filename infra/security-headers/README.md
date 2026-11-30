# Security header proxy — prepared, not active

GitHub Pages serves the website directly today. Committing this directory does
not activate headers. Deployment requires a Cloudflare account and an active,
proxied `viveson.in` zone. No DNS or CDN account has been configured by this change.

## Intended headers

- `Strict-Transport-Security: max-age=31536000`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Content-Security-Policy: frame-ancestors 'none'` (preserving any upstream CSP)

The page-level CSP continues to restrict resources and FormSubmit destinations.
HSTS deliberately excludes `includeSubDomains` and `preload`, because unrelated
subdomains have not been checked for HTTPS readiness.

## Activation prerequisites

1. Sign in to the domain's DNS account (observed nameservers are GoDaddy's
   `ns05.domaincontrol.com` / `ns06.domaincontrol.com`) and a Cloudflare account.
2. Before any nameserver change, copy and verify ALL existing DNS records,
   especially MX, SPF, DKIM, DMARC and verification TXT records. Keep email records
   DNS-only. Keep the GitHub Pages origin A records and repository `CNAME` intact.
3. Activate the Cloudflare zone, enable the proxy for the website hostname, and
   ensure edge TLS is ready. Use Full (strict) origin TLS. Do not use Flexible TLS.
4. Using the official Wrangler CLI, authenticate and deploy this config:
   `npx wrangler deploy --config infra/security-headers/wrangler.jsonc`.
   This is a Worker ROUTE, not a Worker Custom Domain or a Pages migration.
5. Verify headers on `https://viveson.in/`, `/contact.html`, a CSS file and a 404;
   verify HTTP redirects to HTTPS and compare all website content with the origin.
   Retest the FormSubmit handoff and the email fallback. Check mail DNS records.

The Worker only routes the apex hostname. If a `www` website is required later,
inspect its existing redirect and configure/test it separately.

## Rollback

Remove the Worker route to restore the unmodified origin responses while leaving
the GitHub Pages website in place. Do not disable HTTPS: browsers that received
HSTS will require it until the policy expires. If retiring HSTS, serve
`Strict-Transport-Security: max-age=0` over HTTPS before removing the proxy.

Official references:
- https://developers.cloudflare.com/workers/examples/alter-headers/
- https://developers.cloudflare.com/workers/configuration/routing/routes/
