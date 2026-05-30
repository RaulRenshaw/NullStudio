# Validation Report: VS-010

## Disposition

reportable

## Evidence

The dependency audit completed against the npm registry and reported two moderate instances through node_modules/mercadopago -> uuid. npm's suggested automatic fix would force mercadopago@0.5.0, a breaking downgrade, so remediation should be reviewed manually.

## Affected Lines

- package.json:21
- package-lock.json
