import { databaseConfigured, query } from "./db.js";
import { ACCESS_COOKIE, resolveSession } from "./middleware/auth.js";
import { currentTime } from "./utils/helpers.js";

const ADMIN_ROOM = "woodverse-notifications";
const ROLES = ["customer", "vendor", "supplier"];
const MAX_MESSAGE_LENGTH = 2000;

export const userRoom = (userId) => `user:${userId}`;
const roleRoom = (role) => `role:${role}`;
const notificationRoom = (user) => (user.role === "admin" ? ADMIN_ROOM : `${user.role}:${user.id}:notifications`);

/** Closes a user's live connections, for example when their account is suspended. */
export function disconnectUser(io, userId) {
  io?.in(userRoom(userId)).disconnectSockets(true);
}

/** Sends a notification to everyone in an audience ("Vendor", "All", ...) and to admins. */
export function emitToAudience(io, audience, notification) {
  const role = String(audience).toLowerCase();
  const roles = role === "all" ? ROLES : ROLES.filter((item) => item === role);
  io?.to([ADMIN_ROOM, ...roles.map(roleRoom)]).emit("notification:event", notification);
}

function readCookie(header, name) {
  for (const part of String(header || "").split(";")) {
    const index = part.indexOf("=");
    if (index > 0 && part.slice(0, index).trim() === name) {
      try {
        return decodeURIComponent(part.slice(index + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

/**
 * Finds who a message is for: a vendor by account id or business name, or a supplier by
 * account id. Only active accounts on the other side of the conversation can be reached.
 */
async function findRecipient(sender, { recipientId, vendor }) {
  if (!databaseConfigured) return null;
  const otherRole = sender.role === "supplier" ? "vendor" : "supplier";
  const result = recipientId
    ? await query(
        `SELECT u.id, COALESCE(v.business_name, u.full_name) AS name
           FROM users u LEFT JOIN vendors v ON v.user_id = u.id
          WHERE u.id::text = $1 AND u.role = $2 AND u.status = 'active'`,
        [String(recipientId), otherRole]
      )
    : await query(
        `SELECT u.id, v.business_name AS name
           FROM vendors v JOIN users u ON u.id = v.user_id
          WHERE $2 = 'vendor' AND v.business_name = $1 AND u.status = 'active'`,
        [String(vendor || ""), otherRole]
      );
  // Business names are not unique. Never guess between two companies.
  return result.rows.length === 1 ? result.rows[0] : null;
}

export function registerSocketHandlers(io) {
  io.use(async (socket, next) => {
    try {
      const { auth, headers } = socket.handshake;
      // Browsers cannot read the HttpOnly login cookie, so it is taken from the handshake.
      const token = readCookie(headers.cookie, ACCESS_COOKIE) || auth?.token || headers.authorization?.split(" ")[1];
      const { user, error } = await resolveSession(token);
      if (error) return next(new Error(error));
      socket.user = user;
      return next();
    } catch (error) {
      console.error("[socket] sign-in check failed:", error.message);
      return next(new Error("Could not check your sign-in."));
    }
  });

  io.on("connection", (socket) => {
    const { user } = socket;
    const isTrader = ["vendor", "supplier"].includes(user.role);
    socket.join([userRoom(user.id), roleRoom(user.role)]);

    const systemMessage = (text) => socket.emit("vendor:message", {
      id: `notice-${Date.now()}`,
      vendor: "System",
      sender: "system",
      text,
      time: currentTime(),
    });

    socket.on("vendor:join", () => {
      if (!isTrader) return systemMessage("Only vendors and suppliers can use trade messages.");
      return systemMessage("Trade messages are connected.");
    });

    // Messages go only to the person addressed. They are saved first, so the recipient
    // also finds them under /api/messages if they are offline.
    socket.on("vendor:message:send", async (payload, acknowledge) => {
      const reply = (result) => {
        if (typeof acknowledge === "function") acknowledge(result);
        else if (result.error) systemMessage(result.error);
      };
      try {
        const { recipientId, vendor, text } = payload || {};
        const body = String(text || "").trim();
        if (!isTrader) return reply({ error: "Only vendor and supplier accounts can send trade messages." });
        if (!body) return reply({ error: "Message content is required." });
        if (body.length > MAX_MESSAGE_LENGTH) return reply({ error: `Messages can have up to ${MAX_MESSAGE_LENGTH} characters.` });

        const recipient = await findRecipient(user, { recipientId, vendor });
        if (!recipient) return reply({ error: "This contact does not have an active WoodVerse account, so the message was not sent." });

        const senderVendor = await query("SELECT business_name FROM vendors WHERE user_id = $1", [user.id]);
        const result = await query(
          "INSERT INTO messages (sender_id, recipient_id, body) VALUES ($1, $2, $3) RETURNING id",
          [user.id, recipient.id, body]
        );
        io.to(userRoom(recipient.id)).emit("vendor:message", {
          id: result.rows[0].id,
          vendor: senderVendor.rows[0]?.business_name || user.fullName || user.email,
          senderId: user.id,
          sender: user.role,
          text: body,
          time: currentTime(),
        });
        return reply({ ok: true, id: result.rows[0].id });
      } catch (error) {
        console.error("[socket] message failed:", error.message);
        return reply({ error: "The message could not be sent. Please try again." });
      }
    });

    socket.on("notification:join", () => {
      socket.join(notificationRoom(user));
    });

    socket.on("notification:send", ({ audience = "Vendor", source = "WoodVerse", title, message } = {}) => {
      if (user.role !== "admin") return;
      emitToAudience(io, audience, {
        id: `notice-${Date.now()}`,
        audience,
        source,
        title: title || `${audience} notification`,
        message: message || "A new WoodVerse notification was created.",
        time: currentTime(),
      });
    });
  });
}
