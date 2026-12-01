---
name: netlify-docs-verification
description: Mandatory protocol for verifying Netlify features, limits, pricing, and product status against current documentation before recommending them. Use before stating any Netlify capability, limit, price, or config syntax.
---

# Netlify docs verification

Netlify products, limits, and pricing change. Anything in the other Netlify skills is **starting knowledge from general training, not verified**. Verify before you recommend.

## Procedure
1. **Identify the claim** you are about to make (feature exists, syntax, limit, price, default behavior).
2. **Check the source of truth**, in this order:
   - Read-only Netlify tools if available (`get-netlify-coding-context`, project and deploy readers).
   - The Netlify docs via WebFetch or WebSearch (start at https://docs.netlify.com/).
   - The Netlify pricing/plans page for limits and prices.
3. **Record** the URL and the date you checked.
4. **Label** the claim in your hand-off: **[confirmed against docs, <date>, <URL>]** or **[unverified]**.
5. If you cannot reach the docs (network policy), say **[not verified: docs unreachable]** and give the claim as an assumption only.

## Always verify
- Free-tier build minutes, bandwidth, function invocations and runtime limits, Blobs and Forms quotas.
- Product status of Identity, Edge Functions, Forms, Blobs, and any "deprecated" or "beta" features.
- Config syntax for `netlify.toml` keys you are not 100% sure of.
- CLI command names and flags.

## Never
- Quote a limit or price from memory as fact.
- Recommend a feature without confirming it is available on the user's plan (ask the user for the plan or look at the project via the read-only tools).
- Run a state-changing Netlify action; see `approval-gates`.
