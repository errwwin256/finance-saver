import Dexie from "dexie";

export const db = new Dexie("finance_saver");

// v1 (original)
db.version(1).stores({
  transactions: "++id, date, type, categoryId, amount, createdAt",
  categories: "++id, type, name",
  goals: "++id, name, targetAmount, createdAt",
  goalEntries: "++id, goalId, date, amount, createdAt",
});

// v2 (adds recurring)
db.version(2).stores({
  // Add recurrenceId + recurrenceKey indexes so we can prevent duplicates
  transactions:
    "++id, date, type, categoryId, amount, createdAt, recurrenceId, recurrenceKey",
  categories: "++id, type, name",
  goals: "++id, name, targetAmount, createdAt",
  goalEntries: "++id, goalId, date, amount, createdAt",

  // New table: recurring rules
  recurrences:
    "++id, active, type, categoryId, amount, startDate, cadence, dayOfMonth, dayOfWeek, lastGeneratedYm",
});
