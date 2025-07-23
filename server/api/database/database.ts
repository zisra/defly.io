import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";

const database = new DatabaseSync(`${import.meta.dirname}/main.db`);

try {
  const schema = await readFile(`${import.meta.dirname}/schema.sql`, "utf-8");
  database.exec(schema);
} catch (error) {
  console.error("Failed to initialize database:", error);
}

export { database };
