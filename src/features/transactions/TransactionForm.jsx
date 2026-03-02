import { useEffect, useState } from "react";
import Button from "../../components/ui/Button.jsx";
import Input from "../../components/ui/Input.jsx";
import { TX_TYPES } from "../../lib/constants.js";
import { toISODate } from "../../lib/format.js";
import { getCategoriesByType } from "../../db/queries.js";

export default function TransactionForm({ initial, onCancel, onSubmit }) {
  const [type, setType] = useState(initial?.type || "expense");
  const [date, setDate] = useState(initial?.date || toISODate());
  const [amount, setAmount] = useState(initial?.amount ?? "");
  const [note, setNote] = useState(initial?.note || "");
  const [categoryId, setCategoryId] = useState(initial?.categoryId || "");
  const [cats, setCats] = useState([]);

  useEffect(() => {
    async function load() {
      const list = await getCategoriesByType(type);
      setCats(list);
      // reset category if not in list
      if (
        categoryId &&
        !list.some((c) => String(c.id) === String(categoryId))
      ) {
        setCategoryId("");
      }
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  function submit(e) {
    e.preventDefault();
    const amt = Number(amount);
    if (!date) return alert("Choose a date");
    if (!Number.isFinite(amt) || amt <= 0) return alert("Amount must be > 0");

    onSubmit({
      type,
      date,
      amount: amt,
      note: note.trim(),
      categoryId: categoryId ? Number(categoryId) : null,
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="text-xs text-white/50">Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="mt-1 w-full rounded-xl border border-purple-800/30 bg-brand-800/50 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/60"
          >
            {TX_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs text-white/50">Date</label>
          <Input
            className="mt-1"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="text-xs text-white/50">Amount</label>
          <Input
            className="mt-1"
            type="number"
            inputMode="numeric"
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>

        <div>
          <label className="text-xs text-white/50">Category</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="mt-1 w-full rounded-xl border border-purple-800/30 bg-brand-800/50 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/60"
          >
            <option value="">(Optional)</option>
            {cats.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="text-xs text-white/50">Note</label>
        <Input
          className="mt-1"
          placeholder="e.g. lunch, salary, bills..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">{initial?.id ? "Save" : "Add"}</Button>
      </div>
    </form>
  );
}
