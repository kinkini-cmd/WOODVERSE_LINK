/**
 * OrderIntake — Core order placement and retrieval module.
 *
 * Interface:
 *   place(input) -> OrderResult
 *   get(query) -> PaginatedOrders
 *   getById(id, user) -> Order
 *
 * Owns order preparation, domain rules, and persistence orchestration without HTTP concerns.
 */

import OrderDAO from '../../dao/OrderDAO.js';
import ProductDAO from '../../dao/ProductDAO.js';
import VendorDAO from '../../dao/VendorDAO.js';
import { withTransaction } from '../../db.js';
import { createRestockNotifications } from '../restock.js';
import {
  VendorNotFoundError,
  InvalidItemsError,
  InvalidOrderStatusError,
  MultiVendorNotSupportedError,
  ProductNotFoundError,
  OrderNotFoundError,
  UnauthorizedOrderAccessError,
} from './errors.js';
import { calculatePricing } from './pricing.js';
import { parseOrderItems, buildFulfillmentPlan } from './fulfillment.js';

const dao = OrderDAO;

const MAX_PAGE_SIZE = 100;

// Looked up before a transaction opens: borrowing a second pooled connection inside one
// could leave every connection waiting for another.
async function findOwnVendor(user) {
  return user.role === 'vendor' ? VendorDAO.findByUserId(user.id) : null;
}

async function prepareOrder(user, rawItems, { requestedVendorId, ownVendor, client } = {}) {
  const { items } = parseOrderItems(rawItems);
  const ids = items.map(({ id }) => id);
  const found = client
    ? await ProductDAO.findByIdsForUpdate(client, ids)
    : (await Promise.all(ids.map((id) => ProductDAO.findById(id)))).filter(Boolean);
  const catalogProducts = ids.map((id) => {
    const product = found.find((row) => row.id === id);
    if (!product || (product.status !== 'published' && user.role !== 'admin')) {
      throw new ProductNotFoundError(id);
    }
    return product;
  });

  const vendorIds = [...new Set(catalogProducts.map((product) => product.vendor_id).filter(Boolean))];
  if (vendorIds.length === 0) {
    throw new VendorNotFoundError('The selected products do not belong to a vendor.');
  }
  if (vendorIds.length > 1) throw new MultiVendorNotSupportedError();

  const vendorId = vendorIds[0];
  if (user.role === 'vendor') {
    if (!ownVendor || String(ownVendor.id) !== String(vendorId)) {
      throw new UnauthorizedOrderAccessError('You can only order from your own catalog.');
    }
  }
  if (user.role === 'admin' && requestedVendorId && String(requestedVendorId) !== String(vendorId)) {
    throw new UnauthorizedOrderAccessError('The supplied vendor does not match the selected products.');
  }

  return { items, catalogProducts, vendorId };
}

export async function evaluateOrderStock(user, rawItems) {
  const { items, catalogProducts } = await prepareOrder(user, rawItems, { ownVendor: await findOwnVendor(user) });
  const fulfillmentPlan = buildFulfillmentPlan(items, catalogProducts);
  const requiresVendorApproval = fulfillmentPlan.some((item) => item.vendorApprovalRequired);

  return {
    requiresVendorApproval,
    productionTrackingRequired: requiresVendorApproval,
    fulfillmentPlan,
  };
}

/**
 * Places a new order.
 *
 * Everything runs in one transaction with the products locked, so two customers cannot
 * both be sold the last item. Stock is taken for lines that can be fulfilled now; a line
 * that needs manufacturing leaves the shelf stock alone.
 *
 * @param {Object} input
 * @param {Object} input.user - { id, role, email, fullName }
 * @param {string} [input.vendorId] - Optional vendor constraint for admins
 * @param {Array<{productId: string, quantity: number}>} input.items
 * @param {Object} input.shippingAddress
 * @param {string} [input.idempotencyKey] - Repeating a key returns the first order
 * @returns {Promise<Object>} Order result with pricing, fulfillment plan, and metadata
 */
export async function placeOrder(input) {
  const { user, shippingAddress, idempotencyKey } = input;
  if (idempotencyKey !== undefined && (typeof idempotencyKey !== 'string' || !/^[\w-]{8,100}$/.test(idempotencyKey))) {
    throw new InvalidItemsError('idempotencyKey must be 8 to 100 letters, numbers, dashes or underscores.');
  }

  const ownVendor = await findOwnVendor(user);

  return withTransaction(async (client) => {
    if (idempotencyKey) {
      // Two copies of the same request queue here, so the second one finds the first's order.
      await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [`order:${user.id}:${idempotencyKey}`]);
      const existing = await dao.findByIdempotencyKey(client, user.id, idempotencyKey);
      if (existing) return { ...toOrderResult(existing), repeated: true };
    }

    const { items, catalogProducts, vendorId } = await prepareOrder(user, input.items, {
      requestedVendorId: input.vendorId, ownVendor, client,
    });
    const lines = buildFulfillmentPlan(items, catalogProducts).map((line, index) => {
      const unitPrice = Number(catalogProducts[index].price);
      return {
        ...line,
        unitPrice,
        lineTotal: Math.round(unitPrice * line.quantity * 100) / 100,
        // Cancelling only gives back stock that this order really took.
        stockReserved: !line.vendorApprovalRequired,
      };
    });

    for (const line of lines.filter((item) => item.stockReserved)) {
      await client.query('UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2', [line.quantity, line.id]);
    }

    const pricing = calculatePricing(lines);
    const requiresManufacturing = lines.some((line) => line.vendorApprovalRequired);
    const createdOrder = await dao.create({
      customerId: user.id,
      vendorId,
      status: requiresManufacturing ? 'vendor_approval' : 'processing',
      totalAmount: pricing.total,
      requiresManufacturing,
      fulfillmentPlan: JSON.stringify(lines),
      shippingAddress: shippingAddress || {},
      idempotencyKey,
    }, client);
    return toOrderResult(createdOrder, pricing);
  });
}

function toOrderResult(order, pricing) {
  const lines = order.fulfillment_plan;
  return {
    orderId: order.id,
    vendorId: order.vendor_id,
    order,
    status: order.status,
    pricing: pricing || { ...calculatePricing(lines), total: Number(order.total_amount) },
    fulfillmentPlan: lines,
    requiresVendorApproval: order.requires_manufacturing,
    productionTrackingRequired: order.requires_manufacturing,
  };
}

/**
 * Gets orders for a user based on role.
 * @param {Object} user - { id, role }
 * @param {Object} query - { page, limit }
 * @returns {Promise<Object>} Paginated orders
 */
export async function getOrders(user, query = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, parseInt(query.limit, 10) || 20));

  if (user.role === 'admin') {
    return await dao.findAll({ page, limit });
  } else if (user.role === 'vendor') {
    const vendor = await VendorDAO.findByUserId(user.id);
    if (!vendor) {
      return { data: [], meta: { total: 0, page, limit, pages: 0 } };
    }
    return await dao.findByVendorId(vendor.id, { page, limit });
  } else {
    // customer
    const result = await dao.findByCustomerId(user.id, { page, limit });
    for (const order of result.data) {
      order.vendor_name = order.vendor_name || 'Unknown Vendor';
    }
    return result;
  }
}

/**
 * Gets a single order by ID with authorization check.
 * @param {Object} user - { id, role }
 * @param {string} orderId - Order UUID
 * @returns {Promise<Object>} Order details
 */
export async function getOrderById(user, orderId) {
  const order = await dao.findById(orderId);
  if (!order) {
    throw new OrderNotFoundError(orderId);
  }

  // Deny by default: only an admin, the customer who ordered, or the vendor fulfilling it.
  if (user.role === 'admin' || order.customer_id === user.id) return order;
  if (user.role === 'vendor') {
    const vendor = await VendorDAO.findByUserId(user.id);
    if (vendor && order.vendor_id === vendor.id) return order;
  }
  throw new UnauthorizedOrderAccessError();
}

const STATUS_ALIASES = {
  'Approved': 'manufacturing',
  'In Manufacturing': 'manufacturing',
  'Ready for Delivery': 'ready_for_delivery',
  'Shipped': 'shipped',
  'Completed': 'completed',
  'Cancelled': 'cancelled',
};

const ALLOWED_TRANSITIONS = {
  vendor_approval: ['manufacturing'],
  processing: ['ready_for_delivery'],
  manufacturing: ['ready_for_delivery'],
  ready_for_delivery: ['shipped'],
  shipped: ['completed'],
  completed: [],
  cancelled: [],
};

/**
 * Moves an order to its next status.
 * @returns {Promise<{order: Object, restockNotifications: Array<Object>}>}
 */
export async function updateOrderStatus(user, orderId, status) {
  if (user.role !== 'vendor' && user.role !== 'admin') {
    throw new UnauthorizedOrderAccessError();
  }
  const nextStatus = STATUS_ALIASES[status] || status;
  const ownVendor = await findOwnVendor(user);

  return withTransaction(async (client) => {
    // Locked, so two people cannot both cancel the order and return its stock twice.
    const order = await dao.findByIdForUpdate(client, orderId);
    if (!order) throw new OrderNotFoundError(orderId);

    if (user.role === 'vendor' && (!ownVendor || String(order.vendor_id) !== String(ownVendor.id))) {
      throw new UnauthorizedOrderAccessError();
    }

    if (nextStatus === 'cancelled') {
      if (user.role !== 'admin') {
        throw new UnauthorizedOrderAccessError('Only admins can cancel orders.');
      }
      if (order.status === 'completed' || order.status === 'cancelled') {
        throw new InvalidOrderStatusError(`Cannot cancel an order in ${order.status}.`);
      }
      // Goods that already left the workshop are not back on the shelf.
      const restockNotifications = order.status === 'shipped' ? [] : await returnStock(client, order);
      return { order: await dao.updateStatus(orderId, nextStatus, client), restockNotifications };
    }

    if (!ALLOWED_TRANSITIONS[order.status]?.includes(nextStatus)) {
      throw new InvalidOrderStatusError(`Cannot move an order from ${order.status} to ${nextStatus}.`);
    }
    return { order: await dao.updateStatus(orderId, nextStatus, client), restockNotifications: [] };
  });
}

async function returnStock(client, order) {
  const notifications = [];
  const reserved = (order.fulfillment_plan || [])
    .filter((line) => line.stockReserved)
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  for (const line of reserved) {
    const result = await client.query(
      'UPDATE products SET stock_quantity = stock_quantity + $1 WHERE id = $2 RETURNING id, name, stock_quantity',
      [line.quantity, line.id]
    );
    const product = result.rows[0]; // Missing when the product has since been deleted.
    if (product && Number(product.stock_quantity) === line.quantity) {
      notifications.push(...await createRestockNotifications(client, product.id, product.name));
    }
  }
  return notifications;
}

export default {
  placeOrder,
  evaluateOrderStock,
  getOrders,
  getOrderById,
  updateOrderStatus,
};
