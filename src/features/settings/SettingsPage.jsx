import { useEffect, useMemo, useRef, useState } from "react";
import Card from "../../components/ui/Card.jsx";
import Button from "../../components/ui/Button.jsx";
import Input from "../../components/ui/Input.jsx";
import Badge from "../../components/ui/Badge.jsx";
import Modal from "../../components/ui/Modal.jsx";
import {
  exportAllData,
  importAllData,
  getAllCategories,
  addCategory,
  renameCategory,
  deleteCategory,
  isCategoryUsed,
  addRecurrence,
  listRecurrences,
  toggleRecurrence,
  deleteRecurrence,
  generateRecurrencesForMonth,
} from "../../db/queries.js";
import { toISODate } from "../../lib/format.js";
import { listTransactions } from "../../db/queries.js";
import { toCsv, downloadTextFile } from "../../lib/csv.js";
import { useToast } from "../../components/ui/ToastProvider.jsx";

function groupByType(categories) {
  const income = [];
  const expense = [];
  for (const c of categories) {
    if (c.type === "income") income.push(c);
    else expense.push(c);
  }
  income.sort((a, b) => a.name.localeCompare(b.name));
  expense.sort((a, b) => a.name.localeCompare(b.name));
  return { income, expense };
}

export default function SettingsPage() {
  const { push } = useToast();
  const fileRef = useRef(null);
  const [msg, setMsg] = useState("");

  // -----------------------------
  // Categories state
  // -----------------------------
  const [cats, setCats] = useState([]);
  const [newType, setNewType] = useState("expense");
  const [newName, setNewName] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState("");

  const grouped = useMemo(() => groupByType(cats), [cats]);

  async function refreshCategories() {
    const c = await getAllCategories();
    setCats(c);
  }

  useEffect(() => {
    refreshCategories();
  }, []);

  // -----------------------------
  // Recurring state
  // -----------------------------
  const [recur, setRecur] = useState([]);
  const [rOpen, setROpen] = useState(false);

  const [rCadence, setRCadence] = useState("monthly"); // monthly | weekly
  const [rType, setRType] = useState("expense"); // expense | income
  const [rCategoryId, setRCategoryId] = useState("");
  const [rAmount, setRAmount] = useState("");
  const [rNote, setRNote] = useState("");
  const [rStartDate, setRStartDate] = useState(toISODate());
  const [rDayOfMonth, setRDayOfMonth] = useState("1"); // monthly
  const [rDayOfWeek, setRDayOfWeek] = useState("1"); // weekly (Mon default)

  async function refreshRecurrences() {
    const rules = await listRecurrences();
    setRecur(rules);
  }

  useEffect(() => {
    refreshRecurrences();
  }, []);

  // -----------------------------
  // Backup actions
  // -----------------------------
  async function onExport() {
    const data = await exportAllData();
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `finance-saver-backup-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    a.click();

    URL.revokeObjectURL(url);
    setMsg("Exported backup file.");
  }

  async function onExportCsv() {
    const [tx, categories] = await Promise.all([
      listTransactions(),
      getAllCategories(),
    ]);

    const catMap = new Map(categories.map((c) => [c.id, c.name]));

    const rows = tx.map((t) => ({
      id: t.id,
      date: t.date,
      type: t.type,
      category: t.categoryId ? catMap.get(t.categoryId) || "" : "",
      amount: t.amount,
      note: t.note || "",
    }));

    const csv = toCsv(rows, [
      { key: "id", label: "ID" },
      { key: "date", label: "Date" },
      { key: "type", label: "Type" },
      { key: "category", label: "Category" },
      { key: "amount", label: "Amount" },
      { key: "note", label: "Note" },
    ]);

    downloadTextFile(
      `finance-saver-transactions-${new Date().toISOString().slice(0, 10)}.csv`,
      csv,
      "text/csv",
    );

    setMsg("Exported transactions CSV.");
  }
  async function onImportFile(e) {
    const f = e.target.files?.[0];
    if (!f) return;

    try {
      const text = await f.text();
      const payload = JSON.parse(text);
      await importAllData(payload);

      setMsg("Import successful!");
      await Promise.all([refreshCategories(), refreshRecurrences()]);
    } catch (err) {
      setMsg("Import failed: " + (err?.message || "Unknown error"));
    } finally {
      e.target.value = "";
    }
  }

  async function onReset() {
    const ok = confirm("Reset ALL local data? This cannot be undone.");
    if (!ok) return;

    await importAllData({
      version: 1,
      categories: [],
      transactions: [],
      goals: [],
      goalEntries: [],
      // Note: if you update importAllData to support recurrences, add:
      // recurrences: [],
    });

    setMsg("All data cleared.");
    await Promise.all([refreshCategories(), refreshRecurrences()]);
  }

  // -----------------------------
  // Category actions
  // -----------------------------
  async function onAddCategory() {
    try {
      await addCategory({ type: newType, name: newName });
      setNewName("");
      setMsg("Category added.");
      await refreshCategories();
    } catch (e) {
      push({
        tone: "red",
        title: "Failed",
        message: e?.message || "Failed to add category",
      });
    }
  }

  function startEdit(cat) {
    setEditingId(cat.id);
    setEditingName(cat.name);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditingName("");
  }

  async function saveEdit(id) {
    try {
      await renameCategory(id, editingName);
      setMsg("Category updated.");
      cancelEdit();
      await refreshCategories();
    } catch (e) {
      push({
        tone: "red",
        title: "Rename failed",
        message: e?.message || "Failed to rename category",
      });
    }
  }

  async function onDeleteCategory(cat) {
    try {
      const used = await isCategoryUsed(cat.id);
      if (used) {
        push({
          tone: "red",
          title: "Cannot delete",
          message: "This category is used by transactions.",
        });
        return;
      }

      const ok = confirm(`Delete category "${cat.name}"?`);
      if (!ok) return;

      await deleteCategory(cat.id);
      setMsg("Category deleted.");
      await refreshCategories();
    } catch (e) {
      push({
        tone: "red",
        title: "Delete failed",
        message: e?.message || "Failed to delete category",
      });
    }
  }

  // -----------------------------
  // Recurring actions
  // -----------------------------
  async function onCreateRecurrence() {
    const amt = Number(rAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      push({
        tone: "red",
        title: "Invalid amount",
        message: "Amount must be greater than 0",
      });
      return;
    }

    await addRecurrence({
      active: true,
      cadence: rCadence,
      type: rType,
      categoryId: rCategoryId ? Number(rCategoryId) : null,
      amount: amt,
      note: rNote.trim(),
      startDate: rStartDate,
      dayOfMonth: rCadence === "monthly" ? Number(rDayOfMonth || 1) : null,
      dayOfWeek: rCadence === "weekly" ? Number(rDayOfWeek || 1) : null,
    });

    setROpen(false);
    setRAmount("");
    setRNote("");
    setMsg("Recurring rule added.");
    await refreshRecurrences();
  }

  async function onToggleRule(id, active) {
    await toggleRecurrence(id, active);
    await refreshRecurrences();
  }

  async function onDeleteRule(id) {
    const ok = confirm("Delete this recurring rule?");
    if (!ok) return;
    await deleteRecurrence(id);
    await refreshRecurrences();
  }

  async function onGenerateThisMonth() {
    const ym = toISODate().slice(0, 7);
    const res = await generateRecurrencesForMonth(ym);
    setMsg(`Generated ${res.created} transaction(s) for ${ym}.`);
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-semibold">Settings</h2>
        <p className="mt-1 text-sm text-white/50">
          Backup, restore, manage categories, and recurring rules.
        </p>
      </div>

      {/* Backup */}
      <Card>
        <div className="text-sm font-semibold">Backup</div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button onClick={onExport}>Export JSON Backup</Button>

          <Button variant="secondary" onClick={() => fileRef.current?.click()}>
            Import JSON Backup
          </Button>
          <Button variant="secondary" onClick={onExportCsv}>
            Export CSV (Transactions)
          </Button>

          <Button variant="ghost" onClick={onReset}>
            Reset data
          </Button>

          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={onImportFile}
          />
        </div>

        {msg ? <div className="mt-3 text-sm text-white/60">{msg}</div> : null}
      </Card>

      {/* Categories */}
      <Card>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-sm font-semibold">Categories</div>
            <div className="mt-1 text-xs text-white/50">
              Add, rename, or delete categories. Deleting is blocked if used.
            </div>
          </div>
          <Button variant="secondary" onClick={refreshCategories}>
            Refresh
          </Button>
        </div>

        {/* Add new category */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <div className="text-xs text-white/50">Type</div>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value)}
              className="mt-1 w-full rounded-xl border border-purple-800/30 bg-brand-800/50 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/60"
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <div className="text-xs text-white/50">Name</div>
            <div className="mt-1 flex gap-2">
              <Input
                placeholder="e.g. Groceries"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
              <Button onClick={onAddCategory} disabled={!newName.trim()}>
                Add
              </Button>
            </div>
          </div>
        </div>

        {/* Lists */}
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <CategoryList
            title="Expense categories"
            tone="red"
            items={grouped.expense}
            editingId={editingId}
            editingName={editingName}
            setEditingName={setEditingName}
            onEdit={startEdit}
            onCancel={cancelEdit}
            onSave={saveEdit}
            onDelete={onDeleteCategory}
          />

          <CategoryList
            title="Income categories"
            tone="green"
            items={grouped.income}
            editingId={editingId}
            editingName={editingName}
            setEditingName={setEditingName}
            onEdit={startEdit}
            onCancel={cancelEdit}
            onSave={saveEdit}
            onDelete={onDeleteCategory}
          />
        </div>
      </Card>

      {/* Recurring */}
      <Card>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-sm font-semibold">Recurring transactions</div>
            <div className="mt-1 text-xs text-white/50">
              Create rules (monthly/weekly) and generate them each month.
            </div>
          </div>

          <div className="flex gap-2">
            <Button variant="secondary" onClick={onGenerateThisMonth}>
              Generate this month
            </Button>
            <Button onClick={() => setROpen(true)}>+ Add rule</Button>
          </div>
        </div>

        <div className="mt-4 space-y-2">
          {recur.length === 0 ? (
            <div className="text-sm text-white/50">No recurring rules yet.</div>
          ) : (
            recur.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-purple-800/20 bg-brand-800/30 px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="truncate text-sm font-semibold">
                      {r.note || "(Recurring)"} • {r.cadence}
                    </div>
                    <Badge tone={r.type === "expense" ? "red" : "green"}>
                      {r.type}
                    </Badge>
                    <Badge tone={r.active ? "green" : "slate"}>
                      {r.active ? "active" : "paused"}
                    </Badge>
                  </div>

                  <div className="mt-1 text-xs text-white/40">
                    ₱{Number(r.amount || 0).toLocaleString("en-PH")} • start{" "}
                    {r.startDate || "—"}{" "}
                    {r.cadence === "monthly" ? `• day ${r.dayOfMonth}` : ""}
                    {r.cadence === "weekly" ? `• weekday ${r.dayOfWeek}` : ""}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => onToggleRule(r.id, !r.active)}
                  >
                    {r.active ? "Pause" : "Activate"}
                  </Button>
                  <Button variant="ghost" onClick={() => onDeleteRule(r.id)}>
                    Delete
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        <Modal
          open={rOpen}
          title="Add recurring rule"
          onClose={() => setROpen(false)}
        >
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <div className="text-xs text-white/50">Cadence</div>
                <select
                  value={rCadence}
                  onChange={(e) => setRCadence(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-purple-800/30 bg-brand-800/50 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/60"
                >
                  <option value="monthly">Monthly</option>
                  <option value="weekly">Weekly</option>
                </select>
              </div>

              <div>
                <div className="text-xs text-white/50">Type</div>
                <select
                  value={rType}
                  onChange={(e) => setRType(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-purple-800/30 bg-brand-800/50 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/60"
                >
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <div className="text-xs text-white/50">Start date</div>
                <Input
                  className="mt-1"
                  type="date"
                  value={rStartDate}
                  onChange={(e) => setRStartDate(e.target.value)}
                />
              </div>

              <div>
                <div className="text-xs text-white/50">Amount</div>
                <Input
                  className="mt-1"
                  type="number"
                  value={rAmount}
                  onChange={(e) => setRAmount(e.target.value)}
                  placeholder="e.g. 5000"
                />
              </div>
            </div>

            <div>
              <div className="text-xs text-white/50">Category (optional)</div>
              <select
                value={rCategoryId}
                onChange={(e) => setRCategoryId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-purple-800/30 bg-brand-800/50 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/60"
              >
                <option value="">(None)</option>
                {cats
                  .slice()
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.type})
                    </option>
                  ))}
              </select>
            </div>

            {rCadence === "monthly" ? (
              <div>
                <div className="text-xs text-white/50">Day of month</div>
                <Input
                  className="mt-1"
                  type="number"
                  min="1"
                  max="31"
                  value={rDayOfMonth}
                  onChange={(e) => setRDayOfMonth(e.target.value)}
                />
              </div>
            ) : (
              <div>
                <div className="text-xs text-white/50">Day of week</div>
                <select
                  value={rDayOfWeek}
                  onChange={(e) => setRDayOfWeek(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-purple-800/30 bg-brand-800/50 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/60"
                >
                  <option value="0">Sunday</option>
                  <option value="1">Monday</option>
                  <option value="2">Tuesday</option>
                  <option value="3">Wednesday</option>
                  <option value="4">Thursday</option>
                  <option value="5">Friday</option>
                  <option value="6">Saturday</option>
                </select>
              </div>
            )}

            <div>
              <div className="text-xs text-white/50">Note</div>
              <Input
                className="mt-1"
                value={rNote}
                onChange={(e) => setRNote(e.target.value)}
                placeholder="e.g. Rent, Salary, Netflix"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setROpen(false)}>
                Cancel
              </Button>
              <Button onClick={onCreateRecurrence}>Create</Button>
            </div>
          </div>
        </Modal>
      </Card>
    </div>
  );
}

function CategoryList({
  title,
  tone,
  items,
  editingId,
  editingName,
  setEditingName,
  onEdit,
  onCancel,
  onSave,
  onDelete,
}) {
  return (
    <div className="rounded-2xl border border-purple-800/20 bg-brand-800/30 p-4">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold">{title}</div>
        <Badge tone={tone}>{items.length}</Badge>
      </div>

      <div className="mt-3 space-y-2">
        {items.length === 0 ? (
          <div className="text-sm text-white/50">None yet.</div>
        ) : (
          items.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-purple-800/20 bg-brand-900/30 px-3 py-2"
            >
              {editingId === c.id ? (
                <div className="flex flex-1 items-center gap-2">
                  <Input
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                  />
                  <Button
                    onClick={() => onSave(c.id)}
                    disabled={!editingName.trim()}
                  >
                    Save
                  </Button>
                  <Button variant="secondary" onClick={onCancel}>
                    Cancel
                  </Button>
                </div>
              ) : (
                <>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">
                      {c.name}
                    </div>
                    <div className="text-xs text-white/40">id: {c.id}</div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button variant="secondary" onClick={() => onEdit(c)}>
                      Rename
                    </Button>
                    <Button variant="ghost" onClick={() => onDelete(c)}>
                      Delete
                    </Button>
                  </div>
                </>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
