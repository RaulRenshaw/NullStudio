# Attack Path Analysis: VS-005

## Dataflow

public webhook JSON -> payload.data.id -> Mercado Pago API lookup with MP_ACCESS_TOKEN -> service-role Supabase update orders where payment_intent_id matches

## Reachability

Anyone who can reach the endpoint can trigger provider lookups and state transitions for known valid payment IDs.

## Severity

medium
