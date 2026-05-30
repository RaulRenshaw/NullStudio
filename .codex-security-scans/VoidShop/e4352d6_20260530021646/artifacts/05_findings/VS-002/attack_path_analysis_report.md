# Attack Path Analysis: VS-002

## Dataflow

anonymous/authenticated client with anon key -> Supabase REST/JS -> public.users/orders/storage.objects policies USING true WITH CHECK true -> read/write/delete protected data and media

## Reachability

If the base migration ran before hardening, any holder of the anon key can bypass UI controls and operate directly against these tables/bucket.

## Severity

high
