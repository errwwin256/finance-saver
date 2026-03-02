import { db } from "./index.js";
import { toISODate } from "../lib/format.js";

/** -----------------------------
 *  Categories
 *  ----------------------------- */
export async function getAllCategories() {
  return db.categories.toArray();
}

export async function getCategoriesByType(type) {
  return db.categories.where("type").equals(type).sortBy("name");
}

// --- Category CRUD ---
export async function addCategory({ type, name }) {
  const clean = String(name || "").trim();
  if (!clean) throw new Error("Category name required");
  return db.categories.add({ type, name: clean });
}

export async function renameCategory(id, name) {
  const clean = String(name || "").trim();
  if (!clean) throw new Error("Category name required");
  return db.categories.update(id, { name: clean });
}

export async function isCategoryUsed(categoryId) {
  const count = await db.transactions
    .where("categoryId")
    .equals(Number(categoryId))
    .count();
  return count > 0;
}

export async function deleteCategory(id) {
  // safety: block if used
  const used = await isCategoryUsed(id);
  if (used) {
    throw new Error(
      "Category is used by transactions. Remove or reassign those first.",
    );
  }
  return db.categories.delete(id);
}

export async function addRecurrence(rule) {
  // rule: { active, type, categoryId, amount, startDate, cadence, dayOfMonth, dayOfWeek, note }
  return db.recurrences.add({
    active: true,
    note: "",
    lastGeneratedYm: null,
    ...rule,
  });
}

export async function listRecurrences() {
  return db.recurrences.orderBy("id").reverse().toArray();
}

export async function toggleRecurrence(id, active) {
  return db.recurrences.update(id, { active: !!active });
}

export async function deleteRecurrence(id) {
  return db.recurrences.delete(id);
}

/**
 * Generate recurring transactions for a given month (yyyy-mm)
 * - Prevent duplicates using recurrenceKey = `${recurrenceId}:${date}`
 */
export async function generateRecurrencesForMonth(yyyyMm) {
  const rules = await db.recurrences.where("active").equals(true).toArray();

  // Get existing recurrence keys in this month to prevent duplicates
  const monthTx = await db.transactions
    .filter(
      (t) =>
        typeof t.date === "string" &&
        t.date.startsWith(yyyyMm) &&
        t.recurrenceKey,
    )
    .toArray();

  const existingKeys = new Set(monthTx.map((t) => t.recurrenceKey));

  const toAdd = [];
  const [Y, M] = yyyyMm.split("-").map(Number);

  for (const r of rules) {
    // Respect startDate (don’t generate before startDate month)
    if (r.startDate && r.startDate.slice(0, 7) > yyyyMm) continue;

    if (r.cadence === "monthly") {
      const dom = clampDayOfMonth(Y, M, Number(r.dayOfMonth || 1));
      const date = `${yyyyMm}-${String(dom).padStart(2, "0")}`;

      // if startDate is within same month and later than date, skip
      if (r.startDate && r.startDate > date) continue;

      const key = `${r.id}:${date}`;
      if (!existingKeys.has(key)) {
        toAdd.push({
          date,
          type: r.type,
          categoryId: r.categoryId ?? null,
          amount: Number(r.amount || 0),
          note: r.note || "(Recurring)",
          createdAt: Date.now(),
          recurrenceId: r.id,
          recurrenceKey: key,
        });
      }
    }

    if (r.cadence === "weekly") {
      // Generate all occurrences of a weekday in the month
      const dow = Number(r.dayOfWeek ?? 1); // 0 Sun ... 6 Sat
      const dates = allWeekdayDatesInMonth(Y, M, dow);

      for (const date of dates) {
        if (r.startDate && r.startDate > date) continue;

        const key = `${r.id}:${date}`;
        if (!existingKeys.has(key)) {
          toAdd.push({
            date,
            type: r.type,
            categoryId: r.categoryId ?? null,
            amount: Number(r.amount || 0),
            note: r.note || "(Recurring)",
            createdAt: Date.now(),
            recurrenceId: r.id,
            recurrenceKey: key,
          });
        }
      }
    }
  }

  if (toAdd.length > 0) {
    await db.transactions.bulkAdd(toAdd);
  }

  // Update lastGeneratedYm (optional but useful)
  await db.recurrences.toCollection().modify({ lastGeneratedYm: yyyyMm });

  return { created: toAdd.length };
}

// Helpers
function daysInMonth(year, month1to12) {
  return new Date(year, month1to12, 0).getDate();
}

function clampDayOfMonth(year, month1to12, day) {
  const dim = daysInMonth(year, month1to12);
  const d = Math.max(1, Math.min(dim, day));
  return d;
}

function allWeekdayDatesInMonth(year, month1to12, dow) {
  const dim = daysInMonth(year, month1to12);
  const out = [];
  for (let day = 1; day <= dim; day++) {
    const d = new Date(year, month1to12 - 1, day);
    if (d.getDay() === dow) {
      out.push(
        `${year}-${String(month1to12).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
      );
    }
  }
  return out;
}
/** -----------------------------
 *  Transactions
 *  ----------------------------- */
export async function addTransaction(data) {
  return db.transactions.add({ ...data, createdAt: Date.now() });
}

export async function updateTransaction(id, data) {
  return db.transactions.update(id, { ...data });
}

export async function deleteTransaction(id) {
  return db.transactions.delete(id);
}

export async function listTransactions() {
  // newest first (by date then createdAt)
  const all = await db.transactions.orderBy("date").reverse().toArray();
  return all.sort((a, b) => {
    if (a.date === b.date) return (b.createdAt || 0) - (a.createdAt || 0);
    return b.date.localeCompare(a.date);
  });
}

export async function getMonthlySummary(yyyyMm) {
  const tx = await db.transactions
    .filter((t) => typeof t.date === "string" && t.date.startsWith(yyyyMm))
    .toArray();

  let income = 0;
  let expense = 0;

  for (const t of tx) {
    const amt = Number(t.amount || 0);
    if (t.type === "income") income += amt;
    if (t.type === "expense") expense += amt;
  }

  return { income, expense, net: income - expense, count: tx.length };
}

/** -----------------------------
 *  Dashboard helpers (new)
 *  ----------------------------- */
export async function getMonthlySummaryByMonth(yyyyMm) {
  const tx = await db.transactions
    .filter((t) => typeof t.date === "string" && t.date.startsWith(yyyyMm))
    .toArray();

  let income = 0;
  let expense = 0;

  for (const t of tx) {
    const amt = Number(t.amount || 0);
    if (t.type === "income") income += amt;
    if (t.type === "expense") expense += amt;
  }

  return { income, expense, net: income - expense, count: tx.length, tx };
}

export async function getMonthlyCategoryBreakdown(yyyyMm) {
  const tx = await db.transactions
    .filter(
      (t) =>
        typeof t.date === "string" &&
        t.date.startsWith(yyyyMm) &&
        t.type === "expense",
    )
    .toArray();

  const totals = new Map();
  for (const t of tx) {
    const key = t.categoryId ?? "uncat";
    totals.set(key, (totals.get(key) || 0) + Number(t.amount || 0));
  }

  return totals;
}

/** -----------------------------
 *  Goals
 *  ----------------------------- */
export async function addGoalEntry(goalId, entry) {
  const [goal, progress] = await Promise.all([
    db.goals.get(goalId),
    getGoalProgress(goalId),
  ]);

  if (!goal) throw new Error("Goal not found");

  const target = Number(goal.targetAmount || 0);
  const current = Number(progress?.total || 0);

  if (!Number.isFinite(target) || target <= 0) {
    throw new Error("Invalid goal target");
  }

  // already completed
  if (goal.completedAt || current >= target) {
    throw new Error("Goal already completed");
  }

  const requested = Number(entry?.amount || 0);
  if (!Number.isFinite(requested) || requested <= 0) {
    throw new Error("Amount must be > 0");
  }

  const remaining = Math.max(0, target - current);
  const finalAmount = Math.min(requested, remaining);

  await db.goalEntries.add({
    goalId,
    ...entry,
    amount: finalAmount,
    createdAt: Date.now(),
  });

  // mark completed when hit target
  if (current + finalAmount >= target) {
    await db.goals.update(goalId, { completedAt: Date.now() });
  }

  return { finalAmount, capped: finalAmount !== requested, remaining };
}

export async function deleteGoal(goalId) {
  const id = Number(goalId);
  if (!Number.isFinite(id)) throw new Error("Invalid goal id");

  await db.transaction("rw", db.goals, db.goalEntries, async () => {
    await db.goalEntries.where("goalId").equals(id).delete();
    await db.goals.delete(id);
  });

  return true;
}
export async function addGoal(goal) {
  return db.goals.add({
    ...goal,
    createdAt: Date.now(),
    completedAt: null,
  });
}
export async function listGoals() {
  // newest first
  return db.goals.orderBy("createdAt").reverse().toArray();
}

export async function getGoalProgress(goalId) {
  const entries = await db.goalEntries.where("goalId").equals(goalId).toArray();
  const total = entries.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  return { total, entries };
}

/** -----------------------------
 *  Backup
 *  ----------------------------- */
export async function exportAllData() {
  const [transactions, categories, goals, goalEntries, recurrences] =
    await Promise.all([
      db.transactions.toArray(),
      db.categories.toArray(),
      db.goals.toArray(),
      db.goalEntries.toArray(),
      db.recurrences ? db.recurrences.toArray() : Promise.resolve([]),
    ]);

  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    transactions,
    categories,
    goals,
    goalEntries,
    recurrences,
  };
}

export async function importAllData(payload) {
  if (!payload || typeof payload !== "object") throw new Error("Invalid file");

  const hasRecurrences = !!db.recurrences;

  await db.transaction(
    "rw",
    db.transactions,
    db.categories,
    db.goals,
    db.goalEntries,
    ...(hasRecurrences ? [db.recurrences] : []),
    async () => {
      await Promise.all([
        db.transactions.clear(),
        db.categories.clear(),
        db.goals.clear(),
        db.goalEntries.clear(),
        ...(hasRecurrences ? [db.recurrences.clear()] : []),
      ]);

      if (Array.isArray(payload.categories))
        await db.categories.bulkAdd(payload.categories);

      if (Array.isArray(payload.transactions))
        await db.transactions.bulkAdd(payload.transactions);

      if (Array.isArray(payload.goals)) await db.goals.bulkAdd(payload.goals);

      if (Array.isArray(payload.goalEntries))
        await db.goalEntries.bulkAdd(payload.goalEntries);

      if (hasRecurrences && Array.isArray(payload.recurrences))
        await db.recurrences.bulkAdd(payload.recurrences);
    },
  );
}
