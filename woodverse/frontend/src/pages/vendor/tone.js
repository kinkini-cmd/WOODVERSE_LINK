import { getWarehouseUsage } from "./inventory.js";
import { productionStages } from "./seed.js";

export function getOrderTone(status) {
  if (status === "Approved") return "bg-[#d9ecd8] text-[#2f6757]";
  if (status === "Vendor Approval" || status === "Awaiting Approval") return "bg-[#eef6fd] text-[#3d82bd]";
  if (status === "Completed") return "bg-[#d9ecd8] text-[#2f6757]";
  if (status === "Awaiting Payment") return "bg-[#fff0cd] text-amber-800";
  if (status === "Cancelled") return "bg-[#ece7df] text-muted";
  if (status === "In Manufacturing") return "bg-[#eef6fd] text-[#3d82bd]";
  if (status === "Ready for Delivery" || status === "Shipped") return "bg-[#e6f4ea] text-forest";
  return "bg-[#ffd0a8] text-brand-900";
}

export function getQuoteTone(status) {
  if (status === "Approved") return "bg-[#d9ecd8] text-[#2f6757]";
  if (status === "Sent") return "bg-[#eef6fd] text-[#3d82bd]";
  if (status === "Converted") return "bg-[#e6f4ea] text-forest";
  if (status === "Expired") return "bg-[#ece7df] text-muted";
  return "bg-[#fff0cd] text-brand-700";
}

export function getPurchaseOrderTone(status) {
  if (status === "Received") return "text-forest";
  if (status === "Supplier Confirmed") return "text-[#2f6757]";
  if (status === "In Transit") return "text-[#3d82bd]";
  if (status === "Cancelled") return "text-[#b10015]";
  if (status === "Sent") return "text-brand-700";
  return "text-muted";
}

export function getShipmentTone(status) {
  if (status === "Delivered") return "text-forest";
  if (status === "In Transit") return "text-[#3d82bd]";
  if (status === "Ready for Dispatch") return "text-[#2f6757]";
  if (status === "Delayed") return "text-[#b10015]";
  if (status === "Cancelled") return "text-muted";
  return "text-brand-700";
}

export function getProductionTone(stage) {
  if (stage === "Completed") return "bg-[#d9ecd8] text-forest";
  if (stage === "Quality Check") return "bg-[#eef6fd] text-[#3d82bd]";
  if (stage === "Packing") return "bg-[#e6f4ea] text-forest";
  if (stage === "Carpentry") return "bg-[#ffd0a8] text-brand-900";
  return "bg-[#fff0cd] text-brand-700";
}

export function getProductionProgress(stage) {
  const index = productionStages.indexOf(stage);
  if (index < 0) return 0;
  return Math.round(((index + 1) / productionStages.length) * 100);
}

export function getInventoryTone(status) {
  if (status === "Ready") return "bg-[#d9ecd8] text-forest";
  if (status === "Low Stock") return "bg-[#fff0cd] text-brand-700";
  return "bg-[#fff0f0] text-[#b10015]";
}

export function getWarehouseTone(status) {
  if (status === "Operational") return "bg-[#d9ecd8] text-forest";
  if (status === "Near Capacity") return "bg-[#fff0cd] text-brand-700";
  if (status === "Maintenance") return "bg-[#eef6fd] text-[#3d82bd]";
  return "bg-[#fff0f0] text-[#b10015]";
}

export function getWarehouseGuidance(warehouse) {
  const usage = getWarehouseUsage(warehouse);
  if (warehouse.status === "Maintenance") return "Avoid new transfers until maintenance is completed.";
  if (usage >= 90) return "Stop inbound transfers and move overflow to a lower-use warehouse.";
  if (usage >= 75) return "Use for priority stock only and schedule outbound transfers.";
  return "Capacity is healthy for normal inbound and outbound stock movement.";
}
