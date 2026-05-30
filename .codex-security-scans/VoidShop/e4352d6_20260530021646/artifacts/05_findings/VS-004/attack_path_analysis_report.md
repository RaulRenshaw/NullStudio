# Attack Path Analysis: VS-004

## Dataflow

public POST pixId -> server endpoint -> AbacatePay simulate-payment API with server bearer key -> provider-side payment simulation -> possible paid webhook/order update

## Reachability

A remote non-browser client can call the endpoint directly when deployed with an AbacatePay key. Impact depends on provider behavior and environment.

## Severity

high
