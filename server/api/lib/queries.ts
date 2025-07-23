import { database } from "../database/database";

export const maps = {
  getAll: database.prepare(
    `SELECT name, id, createdAt FROM maps ORDER BY createdAt`,
  ),
  get: database.prepare(`SELECT * FROM maps WHERE id = ?`),
  add: database.prepare(`INSERT INTO maps (name, data) VALUES (?, ?)`),
  update: database.prepare(`UPDATE maps SET name = ?, data = ? WHERE id = ?`),
  delete: database.prepare(`DELETE FROM maps WHERE id = ?`),
};
