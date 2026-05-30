# Attack Path Analysis: VS-003

## Dataflow

browser anon Supabase client -> useHeroConfig save path -> public.hero_config update -> first-viewport storefront hero content changed

## Reachability

Any client able to access the table through Supabase API grants can mutate storefront hero content unless production has out-of-band grants not represented by migrations.

## Severity

high
