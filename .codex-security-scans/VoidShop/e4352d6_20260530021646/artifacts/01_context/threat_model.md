# VoidShop Repository Threat Model

## Overview

VoidShop is a React/Vite storefront with Node/Express local runtime and Vercel-style API handlers. It sells products, manages carts, orders, support email, product media, editorial/home content, and payment flows through Stripe, Mercado Pago, AbacatePay, Supabase, and Resend.

Primary runtime surfaces are:

- Browser app under src/ using a public Supabase anon client.
- Server/API handlers in server.ts and api/*.ts.
- Supabase migrations and RLS policies in *.sql.
- Public storage bucket for product/review/home media.
- Payment webhooks and checkout/Pix creation endpoints.

## Threat Model, Trust Boundaries, and Assumptions

Assets and privileges that matter:

- Supabase service role key and payment provider API keys.
- Customer identity, profile, address, order history, and payment status.
- Admin-only catalog, content, user, support-email, and order controls.
- Product stock and order/payment integrity.
- Public brand/site integrity through product, hero, home, editorial, and media content.

Trust boundaries:

- Anonymous browsers and authenticated customers cross into Supabase through the anon key; RLS must be the enforcement boundary.
- API handlers cross from public HTTP requests to service-role database writes and provider APIs.
- Payment webhooks cross from provider-controlled events to privileged order mutations.
- Admin UI state crosses into backend admin mutations; client state is not a security boundary.
- Uploaded media crosses from browser-controlled files to public storage and public rendering contexts.

Attacker-controlled inputs include HTTP body/query/header values, Supabase access tokens supplied by the browser, product/cart IDs and quantities, support form fields, profile/address fields, uploaded media, localStorage state, Stripe return session IDs, provider webhook payloads, and public URL origins. Operator-controlled inputs include environment variables, provider dashboard settings, Supabase migrations, and deployment origins. Developer-controlled inputs include static assets, package versions, and build configuration.

Assumptions:

- The checked-in migrations are representative of intended production schema setup.
- The public Supabase anon key is intentionally visible to the browser.
- Service role keys are only intended to run on server/API paths.
- Payment providers are authoritative only after local webhook authenticity checks or provider API verification.

## Attack Surface, Mitigations, and Attacker Stories

Relevant attack stories:

- A customer or anonymous user calls Supabase REST/JS APIs directly with the anon key and attempts to bypass UI-only admin controls.
- An authenticated user updates profile/user role fields to gain admin privileges if RLS permits sensitive columns.
- An attacker calls public API handlers to trigger payment-provider actions, payment state changes, or outbound email sends with server secrets.
- An attacker submits webhook payloads with chosen provider payment IDs to cause provider lookups and order status changes.
- An attacker abuses storage/media policies to upload or delete public content.
- A bearer token in a URL leaks through request logs, browser history, proxies, or monitoring.

Existing controls observed:

- Stripe webhook uses raw body signature verification.
- Stripe checkout and most Pix creation paths derive product prices from the database instead of client-supplied prices.
- AbacatePay webhook has query-secret/HMAC support with timing-safe comparison.
- React generally renders user content as text or media URLs rather than direct DOM HTML.

Controls that are security-critical:

- Supabase RLS must protect all privileged and PII-bearing tables.
- Admin decisions must be enforced server-side or by RLS policies based on immutable trusted roles.
- Webhooks and privileged provider proxy endpoints must authenticate the provider or caller before using server credentials.
- Payment and stock invariants should be enforced atomically in the database or a server transaction.

## Severity Calibration (Critical, High, Medium, Low)

Critical examples: direct unauthenticated service-role arbitrary database write, payment forgery that marks unpaid orders paid without provider validation, or leakage of service-role/payment provider secrets.

High examples: RLS role escalation to admin, stale public policies exposing orders/users/storage writes, unauthenticated privileged provider actions that can complete or simulate payments, or public mutation of storefront content.

Medium examples: unauthenticated webhook triggers that still verify provider state before writing, support email abuse through a server email key, bearer tokens in URLs, HTML injection into emails, or non-atomic order/stock integrity flaws.

Low examples: same-site open redirect/checkout redirect abuse, public support email address disclosure, missing hardening on SECURITY DEFINER search_path where direct exploitability is not evident, or admin-only content injection.
