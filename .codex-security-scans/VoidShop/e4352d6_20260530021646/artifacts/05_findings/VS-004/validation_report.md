# Validation Report: VS-004

## Disposition

reportable

## Evidence

Direct source review found no user/admin auth, environment guard, ownership check, or test-only restriction before the provider call.

## Affected Lines

- api/abacatepay-simulate-payment.ts:18-32
- server.ts:461-476
- api/abacatepay-webhook-core.ts:151-198
