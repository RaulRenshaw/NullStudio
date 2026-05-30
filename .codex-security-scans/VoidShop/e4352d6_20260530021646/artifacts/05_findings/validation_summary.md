# Validation Summary

All nine deduped candidates have discovery, validation, and attack-path receipts in their per-candidate ledgers.

- VS-001: reportable; Direct SQL evidence shows role/status columns and self-update policy with only auth.uid() = id. No column-level restriction, trigger, or policy preventing role changes was found.
- VS-002: reportable; Reviewed migration drop/create policy statements. Product/category broad policies are dropped, but legacy users, orders, and storage policies are not removed.
- VS-003: reportable; No ALTER TABLE hero_config ENABLE ROW LEVEL SECURITY or policy definitions were found. The hook updates hero_config from client code.
- VS-004: reportable; Direct source review found no user/admin auth, environment guard, ownership check, or test-only restriction before the provider call.
- VS-005: reportable; Provider lookup prevents pure forged-paid updates, but no signature/shared secret/IP allowlist/event authenticity check exists before privileged provider/API work.
- VS-006: reportable; Direct code evidence shows no auth, CAPTCHA, rate limit, allowlisted origin, or HTML escaping before sendViaResend.
- VS-007: reportable; Direct source evidence shows token construction in a URL. URLs commonly enter logs, history, proxies, monitoring, and referrer chains.
- VS-008: reportable; Checkout pricing is server-derived, so this does not affect amount integrity. The remaining issue is brand/phishing abuse after a legitimate Stripe-hosted checkout.
- VS-009: reportable; Source review shows no DB trigger/RPC/transaction lock enforcing stock decrement. Severity depends on production deployment path and inventory requirements.
- VS-010: reportable; The dependency audit completed against the npm registry and reported two moderate instances through node_modules/mercadopago -> uuid. npm's suggested automatic fix would force mercadopago@0.5.0, a breaking downgrade, so remediation should be reviewed manually.
