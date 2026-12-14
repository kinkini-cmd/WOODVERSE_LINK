import { Router } from "express";
import { databaseConfigured, query } from "../db.js";
import { asyncHandler } from "../utils/helpers.js";
import { authenticateToken, authorizeRoles } from "../middleware/auth.js";
import { placeOrder, evaluateOrderStock, getOrders, getOrderById, updateOrderStatus } from "../modules/order-intake/index.js";
import { createSocketIONotificationAdapter } from "../modules/order-intake/notification-adapter.js";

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
    });

    // Emit notification via adapter
    const notificationAdapter = createSocketIONotificationAdapter(request.io, query);
    await notificationAdapter.notifyOrderPlaced({
      type: 'order.placed',
      orderId: result.orderId,
      customerId: result.userId || request.user.id,
      vendorId: result.vendorId,
      requiresManufacturing: result.requiresVendorApproval,
      items: request.body?.items,
    });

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

    const order = await updateOrderStatus(request.user, request.params.id, status);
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
