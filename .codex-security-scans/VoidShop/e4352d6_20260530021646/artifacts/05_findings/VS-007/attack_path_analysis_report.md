# Attack Path Analysis: VS-007

## Dataflow

browser session.access_token -> URL query accessToken -> server req.query -> Supabase auth.getUser

## Reachability

Any user using Pix polling sends their bearer token through URL-bearing infrastructure until token expiry.

## Severity

medium
