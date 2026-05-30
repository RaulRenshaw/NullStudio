# Validation Report: VS-006

## Disposition

reportable

## Evidence

Direct code evidence shows no auth, CAPTCHA, rate limit, allowlisted origin, or HTML escaping before sendViaResend.

## Affected Lines

- api/send-email.ts:88-109
- api/send-email.ts:127-132
- api/send-email.ts:203-207
- src/components/SupportView.tsx:33-43
