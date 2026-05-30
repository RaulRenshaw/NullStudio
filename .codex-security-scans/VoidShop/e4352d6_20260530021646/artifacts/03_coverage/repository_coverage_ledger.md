# Repository Coverage Ledger

| Row | Boundary | Risk Area | Candidate | Disposition | Evidence |
|---|---|---|---|---|---|
| R01 | profiles role/admin RLS | Authorization / privilege escalation | VS-001 | Reported | VS-001. profiles_update_own allows full-row self update while role/status are trusted for admin decisions. |
| R02 | legacy users/orders/storage policies | RLS object isolation and public media writes | VS-002 | Reported | VS-002. Base permissive policies are not dropped by later migrations. |
| R03 | hero_config | Admin-only storefront content | VS-003 | Reported | VS-003. Table lacks RLS/policies while browser updates it. |
| R04 | AbacatePay simulate payment | Privileged provider action | VS-004 | Reported | VS-004. Public endpoint proxies simulate-payment with server key. |
| R05 | Mercado Pago webhook | Webhook authenticity and service-role state mutation | VS-005 | Reported | VS-005. Provider lookup exists but no local signature/secret check. |
| R06 | Support email | Email abuse and HTML injection | VS-006 | Reported | VS-006. Public send path and unescaped HTML. |
| R07 | Pix status polling | Bearer token transport | VS-007 | Reported | VS-007. accessToken is sent in query string. |
| R08 | Stripe checkout redirect | Post-checkout redirect abuse | VS-008 | Reported | VS-008. successUrl/cancelUrl are client-controlled. |
| R09 | Order/stock integrity | Race/business invariant | VS-009 | Reported | VS-009. Missing transaction/stock checks across payment flows. |
| R10 | npm dependencies | Vulnerable dependency | VS-010 | Reported | VS-010. npm audit reports mercadopago depends on vulnerable uuid versions. |
| R11 | Stripe webhook | Webhook authenticity |  | No issue found | Raw body signature verification is used before trusting event data. |
| R12 | Stripe checkout pricing | Payment amount tampering |  | No issue found | Line items use database product prices and server-side stock checks before creating sessions. |
| R13 | AbacatePay webhook | Webhook authenticity |  | No issue found | Core handler supports secret/HMAC validation before processing trusted event data. |
| R14 | React rendering | Browser XSS from user content |  | No issue found | No concrete dangerouslySetInnerHTML/DOM sink found in reviewed src; email HTML remains separate. |
| R15 | cart_items schema | Cart RLS |  | Needs follow-up | Client uses cart_items, but no migration/schema/policies were found in reviewed SQL. |
| R16 | .ai generated reference assets | Runtime product surface |  | Not applicable | Generated/dev reference assets were in deterministic inventory but are not VoidShop runtime code. |
