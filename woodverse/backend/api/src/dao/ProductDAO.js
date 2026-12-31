import { query } from "../db.js";

const ProductDAO = {
  /**
   * Find a product by ID.
   * @param {string} productId - The product's UUID.
   * @returns {Promise<Object|null>} The product object or null if not found.
   */
  async findById(productId) {
    const result = await query(
      `SELECT p.*, v.business_name AS vendor_name
       FROM products p
       LEFT JOIN vendors v ON v.id = p.vendor_id
       WHERE p.id = $1`,
      [productId]
    );

    return result.rows.length > 0 ? result.rows[0] : null;
  },

  /**
   * Find several products and lock them until the transaction ends.
   * Rows are locked in id order, so two orders for the same products cannot deadlock.
   * @param {Object} client - A client inside an open transaction.
   * @param {string[]} productIds
   */
  async findByIdsForUpdate(client, productIds) {
    const result = await client.query(
      `SELECT p.*, v.business_name AS vendor_name
       FROM products p
       LEFT JOIN vendors v ON v.id = p.vendor_id
       WHERE p.id = ANY($1::uuid[])
       ORDER BY p.id
       FOR UPDATE OF p`,
      [productIds]
    );
    return result.rows;
  },

  /**
   * Find products by vendor ID.
   * @param {string} vendorId - The vendor's UUID.
   * @param {Object} options - Pagination options.
   * @param {number} [options.page=1] - Page number.
   * @param {number} [options.limit=20] - Items per page.
   * @returns {Promise<Object>} {data: [], meta: {total, page, limit, pages}}
   */
  async findByVendorId(vendorId, { page = 1, limit = 20 } = {}) {
    const offset = (page - 1) * limit;

    const countResult = await query("SELECT COUNT(*) FROM products WHERE vendor_id = $1", [vendorId]);
    const total = parseInt(countResult.rows[0].count, 10);

    const result = await query(
      `SELECT p.*, v.business_name AS vendor_name
       FROM products p
       LEFT JOIN vendors v ON v.id = p.vendor_id
       WHERE p.vendor_id = $1
       ORDER BY p.created_at DESC
       LIMIT $2 OFFSET $3`,
      [vendorId, limit, offset]
    );

    return {
      data: result.rows,
      meta: { total, page, limit, pages: Math.ceil(total / limit) },
    };
  },

  /**
   * Create a new product.
   * @param {Object} productData - The product data.
   * @returns {Promise<Object>} The created product object.
   */
  async create(productData) {
    const { vendorId, name, description, category, material, price, stockQuantity, imageUrl, status = "draft" } = productData;

    if (!vendorId || !name) {
      throw new Error("vendorId and name are required.");
    }

    const result = await query(
      `INSERT INTO products (vendor_id, name, description, category, material, price, stock_quantity, image_url, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [vendorId, name, description || null, category || null, material || null, price, stockQuantity || 0, imageUrl || null, status]
    );

    return result.rows[0];
  },

  /**
   * Delete a product.
   * @param {string} productId - The product's UUID.
   * @returns {Promise<void>}
   */
  async delete(productId) {
    await query("DELETE FROM products WHERE id = $1", [productId]);
  },
};

export default ProductDAO;
