import { Router } from "express";
import { databaseConfigured, query } from "../db.js";
import { asyncHandler } from "../utils/helpers.js";
import { authenticateToken, authorizeRoles } from "../middleware/auth.js";
import { placeOrder, evaluateOrderStock, getOrders, getOrderById, updateOrderStatus } from "../modules/order-intake/index.js";
import { createSocketIONotificationAdapter } from "../modules/order-intake/notification-adapter.js";
import { emitRestockNotifications } from "../modules/restock.js";
import { recordAudit } from "../utils/audit.js";

export const ordersRouter = Router();

// POST /api/orders - Place a new order
ordersRouter.post(
  "/api/orders",
  authenticateToken,
  authorizeRoles("customer", "vendor", "admin"),
  asyncHandler(async (request, response) => {
    if (!databaseConfigured) {
      return response.status(503).json({ error: "PostgreSQL is not configured." });
    }

    const result = await placeOrder({
      user: request.user,
      vendorId: request.body?.vendorId,
      items: request.body?.items,
      shippingAddress: request.body?.shippingAddress,
      idempotencyKey: request.body?.idempotencyKey,
    });

    // A repeated request returns the order it already created, without notifying again.
    if (result.repeated) return response.status(200).json(result);

    // The order is saved at this point. A failed notification must not be reported as a
    // failed order, or the customer would order twice.
    try {
      await createSocketIONotificationAdapter(request.io, query).notifyOrderPlaced({
        type: 'order.placed',
        orderId: result.orderId,
        customerId: request.user.id,
        vendorId: result.vendorId,
        requiresManufacturing: result.requiresVendorApproval,
      });
    } catch (error) {
      console.error("[orders] notification failed for", result.orderId, error.message);
    }

    response.status(201).json(result);
  })
);

// GET /api/orders - List orders
ordersRouter.get(
  "/api/orders",
  authenticateToken,
  asyncHandler(async (request, response) => {
    if (!databaseConfigured) {
      return response.status(503).json({ error: "PostgreSQL is not configured." });
    }

    const result = await getOrders(request.user, request.query);
    const payload = {
      data: result.data || [],
      meta: result.meta || { total: (result.data || []).length, page: 1, limit: 20, pages: 1 },
    };
    // Backward-compatible alias for existing clients.
    payload.orders = payload.data;
    response.json(payload);
  })
);

ordersRouter.get(
  "/api/orders/:id",
  authenticateToken,
  asyncHandler(async (request, response) => {
    if (!databaseConfigured) {
      return response.status(503).json({ error: "PostgreSQL is not configured." });
    }

    const result = await getOrderById(request.user, request.params.id);
    response.json(result);
  })
);

ordersRouter.patch(
  "/api/orders/:id/status",
  authenticateToken,
  authorizeRoles("vendor", "admin"),
  asyncHandler(async (request, response) => {
    if (!databaseConfigured) {
      return response.status(503).json({ error: "PostgreSQL is not configured." });
    }

    const status = request.body.status;
    if (!status) {
      return response.status(400).json({ error: "status is required." });
    }

    const { order, restockNotifications } = await updateOrderStatus(request.user, request.params.id, status);
    emitRestockNotifications(request.io, restockNotifications);
    await recordAudit(request.user, { action: "order.status", targetType: "order", targetId: order.id, detail: `Order ${order.id} moved to ${order.status}.` });
    return response.json({ order });
  })
);

// POST /api/orders/evaluate-stock - Evaluate stock without placing order
ordersRouter.post(
  "/api/orders/evaluate-stock",
  authenticateToken,
  asyncHandler(async (request, response) => {
    if (!databaseConfigured) {
      return response.status(503).json({ error: "PostgreSQL is not configured." });
    }

    const evaluation = await evaluateOrderStock(request.user, request.body?.items);
    response.json(evaluation);
  })
);
