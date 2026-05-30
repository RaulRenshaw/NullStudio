# Validation Report: VS-008

## Disposition

reportable

## Evidence

Checkout pricing is server-derived, so this does not affect amount integrity. The remaining issue is brand/phishing abuse after a legitimate Stripe-hosted checkout.

## Affected Lines

- api/create-checkout-session.ts:35
- api/create-checkout-session.ts:123-124
- server.ts:385
- server.ts:440-441
