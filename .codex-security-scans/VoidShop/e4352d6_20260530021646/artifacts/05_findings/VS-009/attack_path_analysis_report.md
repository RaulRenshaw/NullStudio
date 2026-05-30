# Attack Path Analysis: VS-009

## Dataflow

checkout/Pix order creation -> read product/order data -> insert paid/pending order -> non-atomic or missing product stock decrement

## Reachability

Concurrent buyers or Pix buyers can create orders that do not reliably reserve inventory.

## Severity

medium
