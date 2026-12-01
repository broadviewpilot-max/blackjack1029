---
name: netlify-site-config
description: Configure a React/Vite single-page app on Netlify with netlify.toml: build and publish settings, SPA redirects, security and cache headers, deploy contexts. Use when setting up or reviewing Netlify site configuration.
---

# Netlify site configuration

**Starting knowledge, not verified. Follow `netlify-docs-verification` before relying on it.**

## `netlify.toml` skeleton for a Vite + React SPA
```toml
[build]
  command = "npm run build"
  publish = "dist"            # Vite's default output directory

[build.environment]
  NODE_VERSION = "22"          # pin a version; verify what Netlify supports

# SPA fallback: send all unknown paths to the app (keep this AFTER real redirects)
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

# Security headers
[[headers]]
  for = "/*"
  [headers.values]
    X-Content-Type-Options = "nosniff"
    Referrer-Policy = "strict-origin-when-cross-origin"
    X-Frame-Options = "DENY"
    # Add a Content-Security-Policy deliberately; a wrong CSP breaks images and scripts.

# Long-cache fingerprinted assets
[[headers]]
  for = "/assets/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"

# Per-context overrides
[context.deploy-preview]
  command = "npm run build"
[context.production.environment]
  # non-secret flags only
```

## Decisions to make with the Architect
- **CSP:** the card images come from `deckofcardsapi.com`. If hosted images are used, `img-src` must allow that origin; if the API is called from the browser, `connect-src` must too. Self-hosted copies of card images remove that dependency.
- **SPA fallback needed?** Only if the app uses client-side routes. A single-screen game may not.
- **Caching:** fingerprinted build assets can be immutable; `index.html` must not be.

## Checklist
- [ ] Build command and publish directory match the framework.
- [ ] Node version pinned.
- [ ] No secrets in `netlify.toml`; use Netlify environment variables.
- [ ] Redirect order checked (specific before catch-all).
- [ ] Headers reviewed for CSP compatibility with chosen libraries and images.
- [ ] Deploy preview behaves like production.
