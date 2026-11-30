# VIVESON website

Static HTML, CSS, and JavaScript published by GitHub Pages from `master` / root.
Keep `CNAME` containing `viveson.in` when deploying.

## Development and verification

Use Node.js 22.13 or later. Run `npm ci`, `npm run build`, and `npm test`.
Run a local static HTTP server to preview the root directory.
There are no production JavaScript package dependencies.

Shared navigation and footer markup live in `templates/header.html` and
`templates/footer.html`. Edit these sources, then run `npm run build` and commit
the regenerated HTML pages. `npm run check:layout` detects drift. Edit page-specific
content directly in its HTML file. Never commit `node_modules`.

## Contact forms

Forms POST normally to FormSubmit, with CAPTCHA enabled and a `_honey` honeypot.
Visitors leave the site to complete provider-hosted verification. There is no AJAX
success message: the provider controls the result. Inputs are preserved until
navigation; repeated clicks are blocked; returning with Back restores the button.
Native browser validation works without JavaScript. Client-side checks are usability
features, not a replacement for provider-side spam protection and validation.

Every form includes an "Email us directly" fallback pointing to
`mailto:wilson@viveson.in`. It opens the visitor's configured email application;
the visitor still needs to send the email. It does not submit or clear the form.

The recipient must activate FormSubmit for `wilson@viveson.in`. Inbox receipt must
be checked separately from browser completion. Do not submit real personal data in
automated tests. Test fixture messages are used only in local simulated tests.

## Security policy and hosting limits

Every HTML page includes a restrictive meta Content-Security-Policy and a
strict-origin-when-cross-origin referrer policy. Inline scripts are disallowed;
forms can submit only to FormSubmit. Google Fonts CSS/font origins are permitted.
Keep the policy in sync across pages if adding another trusted resource.

GitHub Pages does not provide repository-configurable HTTP response headers.
HSTS, `X-Content-Type-Options: nosniff`, and framing protection (`frame-ancestors`
in a CSP response header, optionally `X-Frame-Options: DENY`) remain hosting tasks.
These cannot be replaced by meta tags or an inert `_headers` file on GitHub Pages.
Configure a reverse proxy/CDN with those headers if full header hardening is needed.
An optional, tested Cloudflare Worker configuration is prepared in
`infra/security-headers/`; it is not active until the DNS/CDN prerequisites and
deployment steps in that directory are completed.
Keep HTTPS enforced in GitHub Pages settings. No DNS/CDN changes are made by this repo.

## Images and animation

The hero uses responsive 640/1024/1672px WebP images. The original PNG is retained
as a source asset. Canvas particles run only while visible, at no more than 30fps,
with lower particle counts on mobile and no canvas animation for reduced motion.

## Test coverage

`npm test` covers all six pages, native CAPTCHA form configuration, local links,
validation, duplicate submission protection, Back navigation, honeypots, focus
trapping/restoration, offscreen/hidden animation suspension, reduced motion,
shared-layout consistency, image budgets, and the custom-domain file.
These local DOM tests do not solve CAPTCHA or prove delivery to the recipient inbox.
