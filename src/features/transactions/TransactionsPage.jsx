import { useEffect, useMemo, useState } from "react";
import Card from "../../components/ui/Card.jsx";
import Button from "../../components/ui/Button.jsx";
import Modal from "../../components/ui/Modal.jsx";
import Badge from "../../components/ui/Badge.jsx";
import Input from "../../components/ui/Input.jsx";
import { formatMoney, toISODate } from "../../lib/format.js";
import {
  addTransaction,
  deleteTransaction,
  listTransactions,
  updateTransaction,
  getAllCategories,
} from "../../db/queries.js";
import TransactionForm from "./TransactionForm.jsx";

const PAGE_SIZE = 10;

export default function TransactionsPage() {
  const [items, setItems] = useState([]);
  const [cats, setCats] = useState([]);

  // modal
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  // filters
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all"); // all | income | expense
  const [categoryId, setCategoryId] = useState("all"); // all | <id>
  const [month, setMonth] = useState(toISODate().slice(0, 7)); // yyyy-mm

  // pagination
  const [visible, setVisible] = useState(PAGE_SIZE);

  const catMap = useMemo(() => {
    const m = new Map();
    for (const c of cats) m.set(c.id, c);
    return m;
  }, [cats]);

  async function refresh() {
    const [tx, categories] = await Promise.all([
      listTransactions(),
      getAllCategories(),
    ]);
    setItems(tx);
    setCats(categories);
  }

  useEffect(() => {
    refresh();
  }, []);

  // reset "Load more" when filters change
  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [search, type, categoryId, month]);

  const monthOptions = useMemo(() => {
    // unique months from existing tx, newest first
    const set = new Set(items.map((t) => (t.date ? t.date.slice(0, 7) : "")));
    set.delete("");
    const list = Array.from(set);
    list.sort((a, b) => b.localeCompare(a));
    // ensure current month shows even if empty
    const current = toISODate().slice(0, 7);
    if (!list.includes(current)) list.unshift(current);
    return list;
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return items.filter((t) => {
      // month
      if (month && t.date && !t.date.startsWith(month)) return false;

      // type
      if (type !== "all" && t.type !== type) return false;

      // category
      if (categoryId !== "all") {
        const cid = Number(categoryId);
        if (Number(t.categoryId || 0) !== cid) return false;
      }

      // search: note + category name
      if (q) {
        const note = (t.note || "").toLowerCase();
        const catName = t.categoryId
          ? (catMap.get(t.categoryId)?.name || "").toLowerCase()
          : "";
        if (!note.includes(q) && !catName.includes(q)) return false;
      }

      return true;
    });
  }, [items, search, type, categoryId, month, catMap]);

  const visibleItems = useMemo(
    () => filtered.slice(0, visible),
    [filtered, visible],
  );
  const canLoadMore = visible < filtered.length;

  function onAdd() {
    setEditing(null);
    setOpen(true);
  }

  function onEdit(t) {
    setEditing(t);
    setOpen(true);
  }

  async function onSubmit(data) {
    if (editing?.id) await updateTransaction(editing.id, data);
    else await addTransaction(data);

    setOpen(false);
    setEditing(null);
    await refresh();
  }

  async function onDelete(t) {
    const ok = confirm("Delete this transaction?");
    if (!ok) return;
    await deleteTransaction(t.id);
    await refresh();
  }

  function clearFilters() {
    setSearch("");
    setType("all");
    setCategoryId("all");
    setMonth(toISODate().slice(0, 7));
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold">Transactions</h2>
          <p className="mt-1 text-sm text-white/50">
            Search, filter, then load more as needed.
          </p>
        </div>
        <Button onClick={onAdd}>+ Add transaction</Button>
      </div>

      {/* Filters */}
      <Card>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div>
            <div className="text-xs text-white/50">Search</div>
            <Input
              className="mt-1"
              placeholder="Search note or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div>
            <div className="text-xs text-white/50">Month</div>
            <select
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="mt-1 w-full rounded-xl border border-purple-800/30 bg-brand-800/50 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/60"
            >
              {monthOptions.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="text-xs text-white/50">Type</div>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="mt-1 w-full rounded-xl border border-purple-800/30 bg-brand-800/50 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/60"
            >
              <option value="all">All</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
          </div>

          <div>
            <div className="text-xs text-white/50">Category</div>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-purple-800/30 bg-brand-800/50 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/60"
            >
              <option value="all">All</option>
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
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm text-white/60">
            Showing{" "}
            <span className="font-semibold text-white">
              {visibleItems.length}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-white">{filtered.length}</span>{" "}
            results
          </div>

          <div className="flex gap-2">
            <Button variant="secondary" onClick={clearFilters}>
              Reset filters
            </Button>
          </div>
        </div>
      </Card>

      {/* List */}
      <Card>
        <div className="flex items-center justify-between">
          <div className="text-sm text-white/60">
            Total in DB: {items.length}
          </div>
          <div className="text-xs text-white/40">Newest first</div>
        </div>

        <div className="mt-4 space-y-2">
          {visibleItems.length === 0 ? (
            <div className="text-sm text-white/50">No matches.</div>
          ) : (
            visibleItems.map((t) => {
              const cat = t.categoryId ? catMap.get(t.categoryId) : null;
              return (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-purple-800/20 bg-brand-800/30 px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="truncate text-sm font-semibold">
                        {t.note || "(No note)"}
                      </div>
                      {cat?.name ? (
                        <Badge tone="slate">{cat.name}</Badge>
                      ) : null}
                      <Badge tone={t.type === "expense" ? "red" : "green"}>
                        {t.type}
                      </Badge>
                    </div>
                    <div className="mt-1 text-xs text-white/40">{t.date}</div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="text-sm font-bold">
                      <span
                        className={
                          t.type === "expense"
                            ? "text-rose-300"
                            : "text-green-300"
                        }
                      >
                        {t.type === "expense" ? "-" : "+"}
                        {formatMoney(t.amount)}
                      </span>
                    </div>

                    <Button variant="secondary" onClick={() => onEdit(t)}>
                      Edit
                    </Button>
                    <Button variant="ghost" onClick={() => onDelete(t)}>
                      Delete
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Load more */}
        <div className="mt-5 flex justify-center">
          {canLoadMore ? (
            <Button
              variant="secondary"
              onClick={() => setVisible((v) => v + PAGE_SIZE)}
            >
              Load 10 more
            </Button>
          ) : (
            <div className="text-xs text-white/40">End of results</div>
          )}
        </div>
      </Card>

      {/* Modal */}
      <Modal
        open={open}
        title={editing?.id ? "Edit transaction" : "Add transaction"}
        onClose={() => {
          setOpen(false);
          setEditing(null);
        }}
      >
        <TransactionForm
          initial={editing}
          onCancel={() => {
            setOpen(false);
            setEditing(null);
          }}
          onSubmit={onSubmit}
        />
      </Modal>
    </div>
  );
}
