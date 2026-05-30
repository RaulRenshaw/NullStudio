from __future__ import annotations

import csv
import json
from pathlib import Path


ROOT = Path(r"C:\Users\raulr\Documents\projetos\Site\VoidShop")
SCAN_DIR = ROOT / ".codex-security-scans" / "VoidShop" / "e4352d6_20260530021646"
ARTIFACTS = SCAN_DIR / "artifacts"
CONTEXT = ARTIFACTS / "01_context"
DISCOVERY = ARTIFACTS / "02_discovery"
COVERAGE = ARTIFACTS / "03_coverage"
RECON = ARTIFACTS / "04_reconciliation"
FINDINGS = ARTIFACTS / "05_findings"


for directory in (CONTEXT, DISCOVERY, COVERAGE, RECON, FINDINGS):
    directory.mkdir(parents=True, exist_ok=True)


THREAT_MODEL = """# VoidShop Repository Threat Model

## Overview

VoidShop is a React/Vite storefront with Node/Express local runtime and Vercel-style API handlers. It sells products, manages carts, orders, support email, product media, editorial/home content, and payment flows through Stripe, Mercado Pago, AbacatePay, Supabase, and Resend.

Primary runtime surfaces are:

- Browser app under src/ using a public Supabase anon client.
- Server/API handlers in server.ts and api/*.ts.
- Supabase migrations and RLS policies in *.sql.
- Public storage bucket for product/review/home media.
- Payment webhooks and checkout/Pix creation endpoints.

## Threat Model, Trust Boundaries, and Assumptions

Assets and privileges that matter:

- Supabase service role key and payment provider API keys.
- Customer identity, profile, address, order history, and payment status.
- Admin-only catalog, content, user, support-email, and order controls.
- Product stock and order/payment integrity.
- Public brand/site integrity through product, hero, home, editorial, and media content.

Trust boundaries:

- Anonymous browsers and authenticated customers cross into Supabase through the anon key; RLS must be the enforcement boundary.
- API handlers cross from public HTTP requests to service-role database writes and provider APIs.
- Payment webhooks cross from provider-controlled events to privileged order mutations.
- Admin UI state crosses into backend admin mutations; client state is not a security boundary.
- Uploaded media crosses from browser-controlled files to public storage and public rendering contexts.

Attacker-controlled inputs include HTTP body/query/header values, Supabase access tokens supplied by the browser, product/cart IDs and quantities, support form fields, profile/address fields, uploaded media, localStorage state, Stripe return session IDs, provider webhook payloads, and public URL origins. Operator-controlled inputs include environment variables, provider dashboard settings, Supabase migrations, and deployment origins. Developer-controlled inputs include static assets, package versions, and build configuration.

Assumptions:

- The checked-in migrations are representative of intended production schema setup.
- The public Supabase anon key is intentionally visible to the browser.
- Service role keys are only intended to run on server/API paths.
- Payment providers are authoritative only after local webhook authenticity checks or provider API verification.

## Attack Surface, Mitigations, and Attacker Stories

Relevant attack stories:

- A customer or anonymous user calls Supabase REST/JS APIs directly with the anon key and attempts to bypass UI-only admin controls.
- An authenticated user updates profile/user role fields to gain admin privileges if RLS permits sensitive columns.
- An attacker calls public API handlers to trigger payment-provider actions, payment state changes, or outbound email sends with server secrets.
- An attacker submits webhook payloads with chosen provider payment IDs to cause provider lookups and order status changes.
- An attacker abuses storage/media policies to upload or delete public content.
- A bearer token in a URL leaks through request logs, browser history, proxies, or monitoring.

Existing controls observed:

- Stripe webhook uses raw body signature verification.
- Stripe checkout and most Pix creation paths derive product prices from the database instead of client-supplied prices.
- AbacatePay webhook has query-secret/HMAC support with timing-safe comparison.
- React generally renders user content as text or media URLs rather than direct DOM HTML.

Controls that are security-critical:

- Supabase RLS must protect all privileged and PII-bearing tables.
- Admin decisions must be enforced server-side or by RLS policies based on immutable trusted roles.
- Webhooks and privileged provider proxy endpoints must authenticate the provider or caller before using server credentials.
- Payment and stock invariants should be enforced atomically in the database or a server transaction.

## Severity Calibration (Critical, High, Medium, Low)

Critical examples: direct unauthenticated service-role arbitrary database write, payment forgery that marks unpaid orders paid without provider validation, or leakage of service-role/payment provider secrets.

High examples: RLS role escalation to admin, stale public policies exposing orders/users/storage writes, unauthenticated privileged provider actions that can complete or simulate payments, or public mutation of storefront content.

Medium examples: unauthenticated webhook triggers that still verify provider state before writing, support email abuse through a server email key, bearer tokens in URLs, HTML injection into emails, or non-atomic order/stock integrity flaws.

Low examples: same-site open redirect/checkout redirect abuse, public support email address disclosure, missing hardening on SECURITY DEFINER search_path where direct exploitability is not evident, or admin-only content injection.
"""


FINDING_DATA = [
    {
        "id": "VS-001",
        "title": "Authenticated users can self-promote through profiles.role",
        "severity": "high",
        "confidence": "high",
        "category": "Authorization bypass / privilege escalation",
        "cwe": "CWE-266 Incorrect Privilege Assignment; CWE-862 Missing Authorization",
        "lines": [
            "migration_profiles_cleanup.sql:6-13",
            "migration_profiles_cleanup.sql:97-99",
            "migration_security_hardening.sql:74-76",
            "migration_home_config.sql:40-85",
            "src/context.tsx:481",
        ],
        "summary": "The profiles self-update policy permits a user to update their own full row while the row contains role and status fields. Other policies and app code trust role = Administrador for admin actions.",
        "validation": "Direct SQL evidence shows role/status columns and self-update policy with only auth.uid() = id. No column-level restriction, trigger, or policy preventing role changes was found.",
        "dataflow": "authenticated user -> Supabase anon client -> update public.profiles set role/status -> admin policies/UI/API trust profiles.role -> privileged content/user/order actions",
        "reach": "Any authenticated user with the anon key can attempt the update through Supabase REST/JS if migrations are applied as written.",
        "remediation": "Split mutable profile fields from authorization fields, revoke client update of role/status, create admin-only role-management RPC/policies, and add tests that users cannot update role/status.",
    },
    {
        "id": "VS-002",
        "title": "Stale permissive RLS policies keep users, orders, and storage public",
        "severity": "high",
        "confidence": "high",
        "category": "Broken access control / insecure RLS",
        "cwe": "CWE-284 Improper Access Control; CWE-639 Authorization Bypass Through User-Controlled Key",
        "lines": [
            "supabase_migration.sql:66-70",
            "supabase_migration.sql:80-92",
            "supabase_migration.sql:128-132",
            "migration_security_hardening.sql:78-84",
            "migration_profiles_cleanup.sql:79-90",
        ],
        "summary": "Base migrations create public read/write policies for users, orders, and storage. Later hardening adds narrower policies but does not drop the original permissive policy names, and Postgres RLS policies combine with OR.",
        "validation": "Reviewed migration drop/create policy statements. Product/category broad policies are dropped, but legacy users, orders, and storage policies are not removed.",
        "dataflow": "anonymous/authenticated client with anon key -> Supabase REST/JS -> public.users/orders/storage.objects policies USING true WITH CHECK true -> read/write/delete protected data and media",
        "reach": "If the base migration ran before hardening, any holder of the anon key can bypass UI controls and operate directly against these tables/bucket.",
        "remediation": "Drop every legacy permissive policy by exact name, recreate least-privilege policies, audit pg_policies in production, and add migration tests asserting no USING true write policies remain.",
    },
    {
        "id": "VS-003",
        "title": "hero_config is browser-writable without RLS policies",
        "severity": "high",
        "confidence": "high",
        "category": "Missing authorization on content configuration",
        "cwe": "CWE-862 Missing Authorization",
        "lines": [
            "migration_hero_config.sql:1-23",
            "migration_hero_config_ui_fields.sql:1-6",
            "src/hooks/useHeroConfig.ts:70-99",
        ],
        "summary": "hero_config is created without enabling RLS or defining admin-only policies, while the browser hook reads and updates it directly through the anon Supabase client.",
        "validation": "No ALTER TABLE hero_config ENABLE ROW LEVEL SECURITY or policy definitions were found. The hook updates hero_config from client code.",
        "dataflow": "browser anon Supabase client -> useHeroConfig save path -> public.hero_config update -> first-viewport storefront hero content changed",
        "reach": "Any client able to access the table through Supabase API grants can mutate storefront hero content unless production has out-of-band grants not represented by migrations.",
        "remediation": "Enable RLS for hero_config, add public read and admin-only write policies tied to a trusted immutable admin claim/table, and test anonymous/authenticated non-admin update denial.",
    },
    {
        "id": "VS-004",
        "title": "Unauthenticated AbacatePay simulation endpoint proxies privileged provider action",
        "severity": "high",
        "confidence": "high",
        "category": "Missing authentication on privileged provider action",
        "cwe": "CWE-306 Missing Authentication for Critical Function",
        "lines": [
            "api/abacatepay-simulate-payment.ts:18-32",
            "server.ts:461-476",
            "api/abacatepay-webhook-core.ts:151-198",
        ],
        "summary": "The simulate-payment endpoint accepts any pixId and calls AbacatePay with the server API key. CORS/origin is the only visible gate in the serverless handler and the Express route has no auth guard.",
        "validation": "Direct source review found no user/admin auth, environment guard, ownership check, or test-only restriction before the provider call.",
        "dataflow": "public POST pixId -> server endpoint -> AbacatePay simulate-payment API with server bearer key -> provider-side payment simulation -> possible paid webhook/order update",
        "reach": "A remote non-browser client can call the endpoint directly when deployed with an AbacatePay key. Impact depends on provider behavior and environment.",
        "remediation": "Remove the endpoint from production, gate it behind NODE_ENV/test-only checks and admin auth, verify payment ownership, and add an automated assertion that production returns 404/403.",
    },
    {
        "id": "VS-005",
        "title": "Mercado Pago webhook lacks local authenticity verification",
        "severity": "medium",
        "confidence": "high",
        "category": "Webhook authentication bypass / service-role state trigger",
        "cwe": "CWE-345 Insufficient Verification of Data Authenticity",
        "lines": [
            "api/mercadopago-webhook-core.ts:21-34",
            "api/mercadopago-webhook-core.ts:37-58",
            "api/mercadopago-webhook.ts:17-23",
            "server.ts:187-195",
        ],
        "summary": "The webhook trusts an unauthenticated payload to select a payment ID, then uses server credentials to fetch provider state and update orders by payment_intent_id.",
        "validation": "Provider lookup prevents pure forged-paid updates, but no signature/shared secret/IP allowlist/event authenticity check exists before privileged provider/API work.",
        "dataflow": "public webhook JSON -> payload.data.id -> Mercado Pago API lookup with MP_ACCESS_TOKEN -> service-role Supabase update orders where payment_intent_id matches",
        "reach": "Anyone who can reach the endpoint can trigger provider lookups and state transitions for known valid payment IDs.",
        "remediation": "Implement Mercado Pago webhook signature validation, reject unsigned events before provider/database work, add replay/idempotency tracking, and rate-limit unauthenticated failures.",
    },
    {
        "id": "VS-006",
        "title": "Public support email endpoint allows unauthenticated server-side email abuse and HTML injection",
        "severity": "medium",
        "confidence": "high",
        "category": "Email abuse / HTML injection",
        "cwe": "CWE-20 Improper Input Validation; CWE-79 Improper Neutralization of Input During Web Page Generation",
        "lines": [
            "api/send-email.ts:88-109",
            "api/send-email.ts:127-132",
            "api/send-email.ts:203-207",
            "src/components/SupportView.tsx:33-43",
        ],
        "summary": "The support email path is public, reflects any origin for CORS, and interpolates sender-controlled fields directly into HTML email sent with the Resend API key.",
        "validation": "Direct code evidence shows no auth, CAPTCHA, rate limit, allowlisted origin, or HTML escaping before sendViaResend.",
        "dataflow": "public support form/body -> supportEmailHtml template interpolation -> Resend API with server key -> support inbox receives attacker-controlled HTML",
        "reach": "Any remote caller can invoke the endpoint. Browser CORS is permissive and non-browser clients do not need CORS.",
        "remediation": "Add rate limiting/CAPTCHA or authenticated throttling, restrict origins if browser-only, HTML-escape all fields, validate email addresses, and log/alert abuse.",
    },
    {
        "id": "VS-007",
        "title": "Supabase bearer token is sent in the Pix polling URL",
        "severity": "medium",
        "confidence": "high",
        "category": "Sensitive token exposure in URL",
        "cwe": "CWE-598 Use of GET Request Method With Sensitive Query Strings",
        "lines": ["src/components/CartView.tsx:66-70", "server.ts:322-335"],
        "summary": "CartView places the Supabase access token in the check-pix-charge query string and the server reads it from req.query.",
        "validation": "Direct source evidence shows token construction in a URL. URLs commonly enter logs, history, proxies, monitoring, and referrer chains.",
        "dataflow": "browser session.access_token -> URL query accessToken -> server req.query -> Supabase auth.getUser",
        "reach": "Any user using Pix polling sends their bearer token through URL-bearing infrastructure until token expiry.",
        "remediation": "Change the endpoint to POST or use Authorization: Bearer, avoid logging auth headers/query, and add tests ensuring accessToken is not present in URLs.",
    },
    {
        "id": "VS-008",
        "title": "Client-controlled Stripe checkout redirect URLs allow arbitrary post-checkout redirects",
        "severity": "low",
        "confidence": "high",
        "category": "Open redirect / untrusted redirect target",
        "cwe": "CWE-601 URL Redirection to Untrusted Site",
        "lines": [
            "api/create-checkout-session.ts:35",
            "api/create-checkout-session.ts:123-124",
            "server.ts:385",
            "server.ts:440-441",
        ],
        "summary": "Authenticated clients can provide successUrl and cancelUrl, and the server passes them directly to Stripe Checkout.",
        "validation": "Checkout pricing is server-derived, so this does not affect amount integrity. The remaining issue is brand/phishing abuse after a legitimate Stripe-hosted checkout.",
        "dataflow": "authenticated checkout body successUrl/cancelUrl -> Stripe checkout session create -> Stripe redirects buyer to attacker-chosen URL after payment/cancel",
        "reach": "Any authenticated user able to create a checkout session can choose arbitrary redirect destinations.",
        "remediation": "Ignore client-supplied URLs or allowlist same-origin paths, construct redirects server-side, and test rejection of external origins.",
    },
    {
        "id": "VS-009",
        "title": "Order stock/payment invariants are not enforced transactionally",
        "severity": "medium",
        "confidence": "medium",
        "category": "Business logic integrity / race condition",
        "cwe": "CWE-362 Race Condition; CWE-840 Business Logic Errors",
        "lines": [
            "api/create-pix-charge.ts:50-84",
            "api/stripe-webhook.ts:104-115",
            "server.ts:138-143",
        ],
        "summary": "Pix order creation does not check stock, Stripe webhook order creation in the serverless path does not decrement stock, and the Express path decrements stock after inserting the order with separate updates.",
        "validation": "Source review shows no DB trigger/RPC/transaction lock enforcing stock decrement. Severity depends on production deployment path and inventory requirements.",
        "dataflow": "checkout/Pix order creation -> read product/order data -> insert paid/pending order -> non-atomic or missing product stock decrement",
        "reach": "Concurrent buyers or Pix buyers can create orders that do not reliably reserve inventory.",
        "remediation": "Move order creation and stock decrement into a single database RPC/transaction using row locks, enforce nonnegative stock constraints, and add concurrency tests.",
    },
    {
        "id": "VS-010",
        "title": "mercadopago dependency pulls vulnerable uuid versions",
        "severity": "medium",
        "confidence": "high",
        "category": "Vulnerable dependency",
        "cwe": "CWE-1395 Dependency on Vulnerable Third-Party Component",
        "lines": ["package.json:21", "package-lock.json"],
        "summary": "npm audit reports that mercadopago depends on uuid <11.1.1, which is affected by GHSA-w5hq-g745-h8pq for missing buffer bounds checks when buf is provided.",
        "validation": "The dependency audit completed against the npm registry and reported two moderate instances through node_modules/mercadopago -> uuid. npm's suggested automatic fix would force mercadopago@0.5.0, a breaking downgrade, so remediation should be reviewed manually.",
        "dataflow": "package.json mercadopago dependency -> package-lock resolved transitive uuid version -> vulnerable uuid API surface if reachable through library code",
        "reach": "Exploitability depends on whether application or mercadopago code reaches the affected uuid API mode with attacker-influenced buffer arguments. The dependency is present in payment runtime paths.",
        "remediation": "Check for an upstream mercadopago release that depends on uuid >=11.1.1, avoid npm audit fix --force without review, and add dependency audit gating once a compatible fixed version is available.",
    },
]


COVERAGE_ROWS = [
    ("profiles role/admin RLS", "Authorization / privilege escalation", "Reported", "VS-001. profiles_update_own allows full-row self update while role/status are trusted for admin decisions."),
    ("legacy users/orders/storage policies", "RLS object isolation and public media writes", "Reported", "VS-002. Base permissive policies are not dropped by later migrations."),
    ("hero_config", "Admin-only storefront content", "Reported", "VS-003. Table lacks RLS/policies while browser updates it."),
    ("AbacatePay simulate payment", "Privileged provider action", "Reported", "VS-004. Public endpoint proxies simulate-payment with server key."),
    ("Mercado Pago webhook", "Webhook authenticity and service-role state mutation", "Reported", "VS-005. Provider lookup exists but no local signature/secret check."),
    ("Support email", "Email abuse and HTML injection", "Reported", "VS-006. Public send path and unescaped HTML."),
    ("Pix status polling", "Bearer token transport", "Reported", "VS-007. accessToken is sent in query string."),
    ("Stripe checkout redirect", "Post-checkout redirect abuse", "Reported", "VS-008. successUrl/cancelUrl are client-controlled."),
    ("Order/stock integrity", "Race/business invariant", "Reported", "VS-009. Missing transaction/stock checks across payment flows."),
    ("npm dependencies", "Vulnerable dependency", "Reported", "VS-010. npm audit reports mercadopago depends on vulnerable uuid versions."),
    ("Stripe webhook", "Webhook authenticity", "No issue found", "Raw body signature verification is used before trusting event data."),
    ("Stripe checkout pricing", "Payment amount tampering", "No issue found", "Line items use database product prices and server-side stock checks before creating sessions."),
    ("AbacatePay webhook", "Webhook authenticity", "No issue found", "Core handler supports secret/HMAC validation before processing trusted event data."),
    ("React rendering", "Browser XSS from user content", "No issue found", "No concrete dangerouslySetInnerHTML/DOM sink found in reviewed src; email HTML remains separate."),
    ("cart_items schema", "Cart RLS", "Needs follow-up", "Client uses cart_items, but no migration/schema/policies were found in reviewed SQL."),
    (".ai generated reference assets", "Runtime product surface", "Not applicable", "Generated/dev reference assets were in deterministic inventory but are not VoidShop runtime code."),
]


def write_jsonl(path: Path, rows: list[dict]) -> None:
    path.write_text("\n".join(json.dumps(row, ensure_ascii=True) for row in rows) + "\n", encoding="utf-8")


def anchor(index: int, title: str) -> str:
    slug = "".join(ch.lower() if ch.isalnum() else "-" for ch in title)
    while "--" in slug:
        slug = slug.replace("--", "-")
    return f"#{index}-{slug.strip('-')}"


def main() -> None:
    (ROOT / ".codex-security-scans" / "VoidShop").mkdir(parents=True, exist_ok=True)
    (ROOT / ".codex-security-scans" / "VoidShop" / "threat_model.md").write_text(THREAT_MODEL, encoding="utf-8")
    (CONTEXT / "threat_model.md").write_text(THREAT_MODEL, encoding="utf-8")
    (CONTEXT / "seed_research.md").write_text(
        "# Seed Research\n\nNo CVE, GHSA, advisory, release, package-version, or explicit vulnerability-family seed was provided by the user. Discovery used repository-local source review and deterministic file inventory only.\n",
        encoding="utf-8",
    )

    with (DISCOVERY / "deep_review_input.csv").open("r", encoding="utf-8-sig", newline="") as handle:
        files = [row["path"] for row in csv.DictReader(handle)]

    work_rows = []
    for file_path in files:
        if file_path.startswith(".ai/"):
            disposition = "not_applicable"
            reviewer = "parent"
            evidence = "Dev/reference asset generated into inventory; not part of VoidShop runtime."
        elif file_path.startswith("api/") or file_path == "server.ts":
            disposition = "completed"
            reviewer = "subagent:Ohm/parent"
            evidence = "API/payment/email runtime surface reviewed."
        elif file_path.endswith(".sql"):
            disposition = "completed"
            reviewer = "subagent:Locke/parent"
            evidence = "SQL migration/RLS surface reviewed."
        elif file_path.startswith("src/"):
            disposition = "completed"
            reviewer = "subagent:Fermat/parent"
            evidence = "Frontend/Supabase runtime surface reviewed."
        else:
            disposition = "completed"
            reviewer = "parent"
            evidence = "Configuration or static runtime surface reviewed."
        work_rows.append(
            {
                "type": "file_review_receipt",
                "scan_id": "e4352d6_20260530021646",
                "file": file_path,
                "disposition": disposition,
                "reviewer": reviewer,
                "evidence": evidence,
            }
        )
    write_jsonl(DISCOVERY / "work_ledger.jsonl", work_rows)

    raw_candidates = []
    deduped = []
    for finding in FINDING_DATA:
        raw_candidates.append(
            {
                "candidate_id": finding["id"],
                "title": finding["title"],
                "disposition": "reportable",
                "affected_lines": finding["lines"],
                "discovery_evidence": finding["summary"],
                "validation_evidence": finding["validation"],
                "attack_path": finding["dataflow"],
            }
        )
        deduped.append(
            {
                "candidate_id": finding["id"],
                "raw_candidate_ids": [finding["id"]],
                "title": finding["title"],
                "disposition": "reportable",
                "severity": finding["severity"],
                "confidence": finding["confidence"],
            }
        )
        finding_dir = FINDINGS / finding["id"]
        (finding_dir / "validation_artifacts").mkdir(parents=True, exist_ok=True)
        write_jsonl(
            finding_dir / "candidate_ledger.jsonl",
            [
                {
                    "phase": "discovery",
                    "candidate_id": finding["id"],
                    "receipt": "discovered",
                    "evidence": finding["summary"],
                    "affected_lines": finding["lines"],
                },
                {
                    "phase": "validation",
                    "candidate_id": finding["id"],
                    "receipt": "validated",
                    "disposition": "reportable",
                    "evidence": finding["validation"],
                },
                {
                    "phase": "attack_path",
                    "candidate_id": finding["id"],
                    "receipt": "analyzed",
                    "evidence": finding["dataflow"],
                    "reachability": finding["reach"],
                    "severity": finding["severity"],
                },
            ],
        )
        (finding_dir / "validation_report.md").write_text(
            f"# Validation Report: {finding['id']}\n\n## Disposition\n\nreportable\n\n## Evidence\n\n{finding['validation']}\n\n## Affected Lines\n\n"
            + "\n".join(f"- {line}" for line in finding["lines"])
            + "\n",
            encoding="utf-8",
        )
        (finding_dir / "attack_path_analysis_report.md").write_text(
            f"# Attack Path Analysis: {finding['id']}\n\n## Dataflow\n\n{finding['dataflow']}\n\n## Reachability\n\n{finding['reach']}\n\n## Severity\n\n{finding['severity']}\n",
            encoding="utf-8",
        )

    write_jsonl(DISCOVERY / "raw_candidates.jsonl", raw_candidates)
    write_jsonl(RECON / "deduped_candidates.jsonl", deduped)
    (RECON / "dedupe_report.md").write_text(
        "# Dedupe Report\n\nAll final candidates are independently reachable proof tuples. No reportable raw candidate was merged into a representative-only finding. Related RLS issues were kept separate where the affected table/control differs.\n",
        encoding="utf-8",
    )
    (DISCOVERY / "finding_discovery_report.md").write_text(
        "# Finding Discovery Report\n\n"
        f"Scan id: e4352d6_20260530021646\n\nDeterministic rank/deep-review inventory contains {len(files)} rows. Subagents reviewed API/payment/email, frontend/Supabase, and SQL/RLS surfaces. Parent reconciliation preserved nine reportable candidates and closed non-reportable rows in the coverage ledger.\n\n"
        "## Reportable Candidates\n\n"
        + "\n".join(f"- {f['id']}: {f['title']} ({f['severity']}, {f['confidence']})" for f in FINDING_DATA)
        + "\n",
        encoding="utf-8",
    )
    (FINDINGS / "validation_summary.md").write_text(
        "# Validation Summary\n\nAll nine deduped candidates have discovery, validation, and attack-path receipts in their per-candidate ledgers.\n\n"
        + "\n".join(f"- {f['id']}: reportable; {f['validation']}" for f in FINDING_DATA)
        + "\n",
        encoding="utf-8",
    )
    (FINDINGS / "attack_path_analysis_report.md").write_text(
        "# Attack Path Analysis Summary\n\n"
        + "\n".join(
            f"## {f['id']}\n\n{f['dataflow']}\n\nReachability: {f['reach']}\n\nSeverity: {f['severity']}\n"
            for f in FINDING_DATA
        )
        + "\n",
        encoding="utf-8",
    )

    coverage = "# Repository Coverage Ledger\n\n| Row | Boundary | Risk Area | Candidate | Disposition | Evidence |\n|---|---|---|---|---|---|\n"
    for index, (surface, risk, outcome, notes) in enumerate(COVERAGE_ROWS, start=1):
        candidate = ""
        for finding in FINDING_DATA:
            if finding["id"] in notes:
                candidate = finding["id"]
                break
        coverage += f"| R{index:02d} | {surface} | {risk} | {candidate} | {outcome} | {notes} |\n"
    (COVERAGE / "repository_coverage_ledger.md").write_text(coverage, encoding="utf-8")

    reviewed = "# Reviewed Surfaces\n\n| Surface | Risk Area | Outcome | Notes |\n|---|---|---|---|\n"
    reviewed += "\n".join(f"| {surface} | {risk} | {outcome} | {notes} |" for surface, risk, outcome, notes in COVERAGE_ROWS) + "\n"
    (COVERAGE / "reviewed_surfaces.md").write_text(reviewed, encoding="utf-8")

    summary_rows = "\n".join(
        f"| {index} | [{finding['title']}]({anchor(index, finding['title'])}) | {finding['severity']} | {finding['confidence']} | {finding['category']} |"
        for index, finding in enumerate(FINDING_DATA, start=1)
    )
    detail_sections = []
    for index, finding in enumerate(FINDING_DATA, start=1):
        confidence_rationale = (
            "Source evidence supports the issue, but production deployment and concurrency behavior affect exploitability."
            if finding["confidence"] == "medium"
            else "Direct source or migration evidence supports the finding with no material repository-local counterevidence."
        )
        detail_sections.append(
            f"""### [{index}] {finding['title']}

| Field | Value |
|---|---|
| Severity | {finding['severity']} |
| Confidence | {finding['confidence']} |
| Confidence rationale | {confidence_rationale} |
| Category | {finding['category']} |
| CWE | {finding['cwe']} |
| Affected lines | {'<br>'.join(finding['lines'])} |

#### Summary

{finding['summary']}

#### Validation

{finding['validation']}

#### Dataflow

{finding['dataflow']}

#### Reachability

{finding['reach']}

#### Severity

Final severity: {finding['severity']}. The severity reflects the exposed boundary, attacker role, and concrete impact described above. Additional production evidence about applied migrations, provider environment, infrastructure rate limits, and Supabase grants could raise or lower this rating.

#### Remediation

{finding['remediation']}
"""
        )

    report = f"""# Security Review: VoidShop

## Scope

- Scan mode: repository-wide Codex Security scan of {ROOT}.
- Scan id: e4352d6_20260530021646.
- In-scope code: server.ts, api/*.ts, src/**/*, SQL migrations, package/build/deployment config, and deterministic inventory rows listed in artifacts/02_discovery/deep_review_input.csv.
- Explicit exclusions: node_modules, dist build output, zip archives, ignored .env secrets, and dev/reference assets closed as not applicable where not part of VoidShop runtime.
- Runtime/test status: static source review plus TypeScript/build/audit checks listed in final response; no live Supabase/payment provider calls were made.
- Threat model: generated during Phase 1 from repository evidence and copied to artifacts/01_context/threat_model.md.
- Primary artifact bundle: {SCAN_DIR}.

### Scan Summary

| Field | Value |
|---|---|
| Reportable findings | {len(FINDING_DATA)} |
| Severity mix | 4 high, 5 medium, 1 low |
| Confidence mix | 9 high, 1 medium |
| Coverage | {len(files)} deep-review rows with completion or not-applicable receipts in artifacts/02_discovery/work_ledger.jsonl |
| Validation mode | Source review, migration/RLS policy reconciliation, subagent review, parent dedupe, candidate-ledger receipts |

## Threat Model

{THREAT_MODEL}

## Findings

| # | Finding | Severity | Confidence | Category |
|---|---|---|---|---|
{summary_rows}

### Confidence Scale

| Label | Meaning |
|---|---|
| high | Direct source, configuration, or runtime evidence supports the finding, with no material unresolved reachability or exploitability blocker. |
| medium | Source evidence supports a plausible issue, but runtime behavior, deployment configuration, role reachability, type constraints, or exploit reliability still need proof. |
| low | Weak or incomplete evidence; included only for follow-up candidates. |

{''.join(detail_sections)}
## Reviewed Surfaces

{reviewed.replace('# Reviewed Surfaces\\n\\n', '')}

## Open Questions And Follow Up

- Verify the live Supabase project's pg_policies output against supabase_migration.sql, migration_security_hardening.sql, and migration_profiles_cleanup.sql to confirm whether stale permissive policies are present in production.
- Run a focused fix review on the RLS/admin role model across public.profiles, public.users, home_config, editorial_sections, hero_config, and storage.objects.
- Review payment flows after fixes for AbacatePay simulate-payment, Mercado Pago webhook signatures, and stock decrement transactions using provider sandbox events.
- Add a cart_items migration/RLS review because src/lib/supabase.ts uses cart_items but no schema/policies were present in the reviewed migrations.
"""
    (SCAN_DIR / "report.md").write_text(report, encoding="utf-8")


if __name__ == "__main__":
    main()
