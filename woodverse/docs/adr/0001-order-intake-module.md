# ADR-0001: Order Intake Module Deepening

**Status**: Accepted
**Date**: 2026-11-24
**Decision Makers**: Claude Opus 4.5, User

## Context

The current order intake logic is spread across:
- `backend/api/src/routes/orders.js` — HTTP handling, auth, validation
- `backend/api/src/services/order.service.js` — pricing, fulfillment, stock eval, notifications
- `backend/api/src/dao/OrderDAO.js` — SQL CRUD
- `backend/api/src/utils/helpers.js` — `parseOrderItems`, `buildFulfillmentPlan`, pricing constants

**Deletion test**: removing `OrderDAO` would concentrate complexity in service + helpers → DAO is shallow.
**No locality**: pricing change touches 4 files.
**Test friction**: requires Express + Socket.IO + DB.

## Decision

Use **OrderIntake** at `backend/api/src/modules/order-intake/` as the single order workflow entry point for placement, stock evaluation, listing, retrieval, and status changes.

- **Order Preparation**: The module validates item IDs, loads products, enforces single-vendor and ownership rules, and computes fulfillment and pricing.
- **Persistence**: The module uses DAOs for product, vendor, user, and order data.
- **HTTP Boundary**: Routes handle authentication, request/response serialization, and notification delivery; they do not prepare order data.
- **Notification Seam**: `NotificationAdapter` interface (starting with `notifyOrderPlaced`) abstracts Socket.IO away.
- **Domain Errors**: Throw specific errors instead of returning status objects.
- **JSDoc Typed**: Formal typedefs for all interface inputs/outputs.

## Consequences

- **Positive**: 
    - 100+ unit test cases for pricing/fulfillment without DB/HTTP.
    - Route tests become trivial (auth + serialization).
    - Clear locality: change a business rule in one file.
    - Improved AI-navigability via single domain entry point.
- **Negative**: The module depends on DAOs, so domain workflow tests need persistence mocks or a test database.
- **Risk**: None identified; preserves existing single-vendor constraints.
