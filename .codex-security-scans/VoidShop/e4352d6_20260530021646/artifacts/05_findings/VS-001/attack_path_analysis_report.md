# Attack Path Analysis: VS-001

## Dataflow

authenticated user -> Supabase anon client -> update public.profiles set role/status -> admin policies/UI/API trust profiles.role -> privileged content/user/order actions

## Reachability

Any authenticated user with the anon key can attempt the update through Supabase REST/JS if migrations are applied as written.

## Severity

high
