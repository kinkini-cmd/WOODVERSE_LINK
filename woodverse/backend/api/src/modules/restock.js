/** Tells waiting customers when a product goes from none in stock to some. */

/** Call inside the transaction that raised the stock. Returns the rows to emit after commit. */
export async function createRestockNotifications(client, productId, productName) {
  const result = await client.query(
    `WITH recipients AS (
       UPDATE product_waitlist
          SET notified_at = NOW()
        WHERE product_id = $1 AND notified_at IS NULL
      RETURNING customer_id
     )
     INSERT INTO user_notifications (user_id, category, title, message, href)
     SELECT customer_id,
            'product_restock',
            'Back in stock',
            $2 || ' is available again. Visit the product page to order it.',
            '/products/' || $1::text
       FROM recipients
     RETURNING user_id, id, title, message, href, created_at`,
    [productId, productName]
  );
  return result.rows;
}

export function emitRestockNotifications(io, notifications) {
  for (const notification of notifications) {
    io?.to(`customer:${notification.user_id}:notifications`).emit("notification:event", {
      id: notification.id,
      category: "product_restock",
      title: notification.title,
      message: notification.message,
      href: notification.href,
      created_at: notification.created_at,
    });
  }
}
