# Reviewed Surfaces

| Surface | Risk Area | Outcome | Notes |
|---|---|---|---|
| profiles role/admin RLS | Authorization / privilege escalation | Reported | VS-001. profiles_update_own allows full-row self update while role/status are trusted for admin decisions. |
| legacy users/orders/storage policies | RLS object isolation and public media writes | Reported | VS-002. Base permissive policies are not dropped by later migrations. |
| hero_config | Admin-only storefront content | Reported | VS-003. Table lacks RLS/policies while browser updates it. |
| AbacatePay simulate payment | Privileged provider action | Reported | VS-004. Public endpoint proxies simulate-payment with server key. |
| Mercado Pago webhook | Webhook authenticity and service-role state mutation | Reported | VS-005. Provider lookup exists but no local signature/secret check. |
| Support email | Email abuse and HTML injection | Reported | VS-006. Public send path and unescaped HTML. |
| Pix status polling | Bearer token transport | Reported | VS-007. accessToken is sent in query string. |
| Stripe checkout redirect | Post-checkout redirect abuse | Reported | VS-008. successUrl/cancelUrl are client-controlled. |
| Order/stock integrity | Race/business invariant | Reported | VS-009. Missing transaction/stock checks across payment flows. |
| npm dependencies | Vulnerable dependency | Reported | VS-010. npm audit reports mercadopago depends on vulnerable uuid versions. |
| Stripe webhook | Webhook authenticity | No issue found | Raw body signature verification is used before trusting event data. |
| Stripe checkout pricing | Payment amount tampering | No issue found | Line items use database product prices and server-side stock checks before creating sessions. |
| AbacatePay webhook | Webhook authenticity | No issue found | Core handler supports secret/HMAC validation before processing trusted event data. |
| React rendering | Browser XSS from user content | No issue found | No concrete dangerouslySetInnerHTML/DOM sink found in reviewed src; email HTML remains separate. |
| cart_items schema | Cart RLS | Needs follow-up | Client uses cart_items, but no migration/schema/policies were found in reviewed SQL. |
| .ai generated reference assets | Runtime product surface | Not applicable | Generated/dev reference assets were in deterministic inventory but are not VoidShop runtime code. |
