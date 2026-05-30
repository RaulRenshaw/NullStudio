# Attack Path Analysis: VS-008

## Dataflow

authenticated checkout body successUrl/cancelUrl -> Stripe checkout session create -> Stripe redirects buyer to attacker-chosen URL after payment/cancel

## Reachability

Any authenticated user able to create a checkout session can choose arbitrary redirect destinations.

## Severity

low
