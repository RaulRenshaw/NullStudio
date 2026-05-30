# Attack Path Analysis: VS-006

## Dataflow

public support form/body -> supportEmailHtml template interpolation -> Resend API with server key -> support inbox receives attacker-controlled HTML

## Reachability

Any remote caller can invoke the endpoint. Browser CORS is permissive and non-browser clients do not need CORS.

## Severity

medium
