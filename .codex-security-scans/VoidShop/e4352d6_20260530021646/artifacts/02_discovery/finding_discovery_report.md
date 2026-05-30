# Finding Discovery Report

Scan id: e4352d6_20260530021646

Deterministic rank/deep-review inventory contains 63 rows. Subagents reviewed API/payment/email, frontend/Supabase, and SQL/RLS surfaces. Parent reconciliation preserved nine reportable candidates and closed non-reportable rows in the coverage ledger.

## Reportable Candidates

- VS-001: Authenticated users can self-promote through profiles.role (high, high)
- VS-002: Stale permissive RLS policies keep users, orders, and storage public (high, high)
- VS-003: hero_config is browser-writable without RLS policies (high, high)
- VS-004: Unauthenticated AbacatePay simulation endpoint proxies privileged provider action (high, high)
- VS-005: Mercado Pago webhook lacks local authenticity verification (medium, high)
- VS-006: Public support email endpoint allows unauthenticated server-side email abuse and HTML injection (medium, high)
- VS-007: Supabase bearer token is sent in the Pix polling URL (medium, high)
- VS-008: Client-controlled Stripe checkout redirect URLs allow arbitrary post-checkout redirects (low, high)
- VS-009: Order stock/payment invariants are not enforced transactionally (medium, medium)
- VS-010: mercadopago dependency pulls vulnerable uuid versions (medium, high)
