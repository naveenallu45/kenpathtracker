const db = require('../config/db');

async function listNotifications(req, res, next) {
  try {
    const result = await db.query(
      `SELECT id, title, body, type, read_at, created_at
       FROM notifications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 30`,
      [req.user.id]
    );

    const unread = result.rows.filter((n) => !n.read_at).length;

    return res.json({
      unread,
      notifications: result.rows.map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        type: n.type,
        read: Boolean(n.read_at),
        createdAt: n.created_at,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

async function markRead(req, res, next) {
  try {
    await db.query(
      `UPDATE notifications
       SET read_at = NOW()
       WHERE user_id = $1 AND read_at IS NULL`,
      [req.user.id]
    );
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
}

module.exports = { listNotifications, markRead };
