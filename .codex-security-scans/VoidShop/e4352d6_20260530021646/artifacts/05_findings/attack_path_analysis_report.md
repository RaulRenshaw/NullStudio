# Attack Path Analysis Summary

## VS-001

authenticated user -> Supabase anon client -> update public.profiles set role/status -> admin policies/UI/API trust profiles.role -> privileged content/user/order actions

Reachability: Any authenticated user with the anon key can attempt the update through Supabase REST/JS if migrations are applied as written.

Severity: high

## VS-002

anonymous/authenticated client with anon key -> Supabase REST/JS -> public.users/orders/storage.objects policies USING true WITH CHECK true -> read/write/delete protected data and media

Reachability: If the base migration ran before hardening, any holder of the anon key can bypass UI controls and operate directly against these tables/bucket.

Severity: high

## VS-003

browser anon Supabase client -> useHeroConfig save path -> public.hero_config update -> first-viewport storefront hero content changed

Reachability: Any client able to access the table through Supabase API grants can mutate storefront hero content unless production has out-of-band grants not represented by migrations.

Severity: high

## VS-004

public POST pixId -> server endpoint -> AbacatePay simulate-payment API with server bearer key -> provider-side payment simulation -> possible paid webhook/order update

Reachability: A remote non-browser client can call the endpoint directly when deployed with an AbacatePay key. Impact depends on provider behavior and environment.

Severity: high

## VS-005

public webhook JSON -> payload.data.id -> Mercado Pago API lookup with MP_ACCESS_TOKEN -> service-role Supabase update orders where payment_intent_id matches

Reachability: Anyone who can reach the endpoint can trigger provider lookups and state transitions for known valid payment IDs.

Severity: medium

## VS-006

public support form/body -> supportEmailHtml template interpolation -> Resend API with server key -> support inbox receives attacker-controlled HTML

Reachability: Any remote caller can invoke the endpoint. Browser CORS is permissive and non-browser clients do not need CORS.

Severity: medium

## VS-007

browser session.access_token -> URL query accessToken -> server req.query -> Supabase auth.getUser

Reachability: Any user using Pix polling sends their bearer token through URL-bearing infrastructure until token expiry.

Severity: medium

## VS-008

authenticated checkout body successUrl/cancelUrl -> Stripe checkout session create -> Stripe redirects buyer to attacker-chosen URL after payment/cancel

Reachability: Any authenticated user able to create a checkout session can choose arbitrary redirect destinations.

Severity: low

## VS-009

checkout/Pix order creation -> read product/order data -> insert paid/pending order -> non-atomic or missing product stock decrement

Reachability: Concurrent buyers or Pix buyers can create orders that do not reliably reserve inventory.

Severity: medium

## VS-010

package.json mercadopago dependency -> package-lock resolved transitive uuid version -> vulnerable uuid API surface if reachable through library code

Reachability: Exploitability depends on whether application or mercadopago code reaches the affected uuid API mode with attacker-influenced buffer arguments. The dependency is present in payment runtime paths.

Severity: medium

