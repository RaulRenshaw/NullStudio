# Validation Report: VS-001

## Disposition

reportable

## Evidence

Direct SQL evidence shows role/status columns and self-update policy with only auth.uid() = id. No column-level restriction, trigger, or policy preventing role changes was found.

## Affected Lines

- migration_profiles_cleanup.sql:6-13
- migration_profiles_cleanup.sql:97-99
- migration_security_hardening.sql:74-76
- migration_home_config.sql:40-85
- src/context.tsx:481
