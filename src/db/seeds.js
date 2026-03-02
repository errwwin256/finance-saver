import { db } from "./index.js";
import { DEFAULT_CATEGORIES } from "../lib/constants.js";

export async function seedIfEmpty() {
  const catCount = await db.categories.count();

  // Only seed default categories if empty
  if (catCount === 0) {
    await db.categories.bulkAdd(DEFAULT_CATEGORIES);
  }
}
