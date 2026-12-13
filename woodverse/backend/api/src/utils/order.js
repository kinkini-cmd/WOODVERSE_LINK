// Backward-compatible import path. Order rules live in the order-intake module.
export {
  buildFulfillmentPlan,
  parseAvailableQuantity,
  uuidPattern,
} from "../modules/order-intake/fulfillment.js";

import { parseOrderItems as parseOrderItemsStrict } from "../modules/order-intake/fulfillment.js";

// Preserve the old result shape while sharing the order-intake validation rules.
export function parseOrderItems(rawItems) {
  try {
    return parseOrderItemsStrict(rawItems);
  } catch (error) {
    return { error: error.message };
  }
}
