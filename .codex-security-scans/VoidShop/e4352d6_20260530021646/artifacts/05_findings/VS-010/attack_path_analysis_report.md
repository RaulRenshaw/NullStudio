# Attack Path Analysis: VS-010

## Dataflow

package.json mercadopago dependency -> package-lock resolved transitive uuid version -> vulnerable uuid API surface if reachable through library code

## Reachability

Exploitability depends on whether application or mercadopago code reaches the affected uuid API mode with attacker-influenced buffer arguments. The dependency is present in payment runtime paths.

## Severity

medium
