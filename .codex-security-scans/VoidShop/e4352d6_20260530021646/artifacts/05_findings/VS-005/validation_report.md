# Validation Report: VS-005

## Disposition

reportable

## Evidence

Provider lookup prevents pure forged-paid updates, but no signature/shared secret/IP allowlist/event authenticity check exists before privileged provider/API work.

## Affected Lines

- api/mercadopago-webhook-core.ts:21-34
- api/mercadopago-webhook-core.ts:37-58
- api/mercadopago-webhook.ts:17-23
- server.ts:187-195
