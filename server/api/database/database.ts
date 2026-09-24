import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const dir = fileURLToPath(new URL(".", import.meta.url));
const database = new DatabaseSync(join(dir, "main.db"));

try {
  const schema = readFileSync(join(dir, "schema.sql"), "utf-8");
  database.exec(schema);
} catch (error) {
  console.error("Failed to initialize database:", error);
}

export { database };
