import { useEffect, useMemo, useState } from "react";
import Card from "../../components/ui/Card.jsx";
import Button from "../../components/ui/Button.jsx";
import Modal from "../../components/ui/Modal.jsx";
import Input from "../../components/ui/Input.jsx";
import Badge from "../../components/ui/Badge.jsx";
import { formatMoney, toISODate } from "../../lib/format.js";
import {
  addGoal,
  addGoalEntry,
  getGoalProgress,
  listGoals,
  deleteGoal,
} from "../../db/queries.js";
import GoalForm from "./GoalForm.jsx";

export default function GoalsPage() {
  const [goals, setGoals] = useState([]);
  const [progress, setProgress] = useState({});
  const [open, setOpen] = useState(false);

  const [entryGoalId, setEntryGoalId] = useState(null);
  const [entryAmount, setEntryAmount] = useState("");
  const [entryOpen, setEntryOpen] = useState(false);
  const [entryErr, setEntryErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function onDeleteGoal(goal) {
    const ok = confirm(
      `Delete "${goal.name}"? This will remove its history too.`,
    );
    if (!ok) return;

    setBusy(true);
    try {
      await deleteGoal(goal.id);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function refresh() {
    const g = await listGoals();
    setGoals(g);

    const pairs = await Promise.all(
      g.map(async (goal) => [goal.id, await getGoalProgress(goal.id)]),
    );

    const prog = Object.fromEntries(pairs);
    setProgress(prog);
  }

  useEffect(() => {
    refresh();
  }, []);

  async function createGoal(data) {
    setBusy(true);
    try {
      await addGoal(data);
      setOpen(false);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  function openAddEntry(goalId) {
    setEntryGoalId(goalId);
    setEntryAmount("");
    setEntryErr("");
    setEntryOpen(true);
  }

  const entryGoal = useMemo(
    () => goals.find((g) => g.id === entryGoalId),
    [goals, entryGoalId],
  );

  const entryGoalTotal = entryGoalId ? progress[entryGoalId]?.total || 0 : 0;
  const entryGoalCompleted =
    !!entryGoal?.completedAt ||
    (entryGoal ? entryGoalTotal >= Number(entryGoal.targetAmount || 0) : false);

  async function addEntry() {
    setEntryErr("");

    const amt = Number(entryAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setEntryErr("Amount must be greater than 0.");
      return;
    }
    if (!entryGoalId || !entryGoal) return;

    const total = entryGoalTotal;
    const target = Number(entryGoal.targetAmount || 0);
    const remaining = Math.max(0, target - total);

    if (remaining <= 0) {
      setEntryErr("This goal is already completed.");
      return;
    }

    // ✅ Auto-cap
    const finalAmt = Math.min(amt, remaining);
    if (finalAmt !== amt) {
      setEntryErr(
        `Capped to remaining: ${formatMoney(finalAmt)} (remaining ${formatMoney(
          remaining,
        )})`,
      );
    }

    setBusy(true);
    try {
      await addGoalEntry(entryGoalId, { amount: finalAmt, date: toISODate() });

      setEntryOpen(false);
      setEntryGoalId(null);
      setEntryAmount("");
      setEntryErr("");
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold">Goals</h2>
          <p className="mt-1 text-sm text-white/50">
            Track savings goals locally. Hit the target to mark completed.
          </p>
        </div>
        <Button onClick={() => setOpen(true)}>+ New goal</Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {goals.length === 0 ? (
          <Card>
            <div className="text-sm text-white/60">No goals yet.</div>
            <div className="mt-2 text-xs text-white/40">
              Create one to start tracking savings.
            </div>
          </Card>
        ) : (
          goals.map((g) => {
            const total = progress[g.id]?.total || 0;
            const target = Number(g.targetAmount || 0);
            const pct =
              target > 0
                ? Math.min(100, Math.round((total / target) * 100))
                : 0;

            const isCompleted = !!g.completedAt || total >= target;
            const badgeTone = isCompleted ? "green" : "violet";

            return (
              <Card
                key={g.id}
                className={
                  isCompleted
                    ? "border-emerald-500/25 shadow-[0_0_60px_rgba(16,185,129,0.12)]"
                    : ""
                }
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-lg font-semibold truncate">
                      {g.name}
                    </div>
                    <div className="mt-1 text-sm text-white/50">
                      {formatMoney(total)} / {formatMoney(target)}
                    </div>

                    {isCompleted ? (
                      <div className="mt-1 text-xs text-emerald-200/80">
                        🎉 Completed{" "}
                        {g.completedAt
                          ? `• ${new Date(g.completedAt).toLocaleDateString()}`
                          : ""}
                      </div>
                    ) : (
                      <div className="mt-1 text-xs text-white/40">
                        {pct}% — keep going!
                      </div>
                    )}
                  </div>

                  <Badge tone={badgeTone}>
                    {isCompleted ? "Completed" : `${pct}%`}
                  </Badge>
                </div>

                <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className={
                      isCompleted
                        ? "h-full bg-gradient-to-r from-emerald-500 to-teal-400"
                        : "h-full bg-gradient-to-r from-violet-600 to-purple-500"
                    }
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="mt-4 flex justify-end gap-2">
                  {isCompleted ? (
                    <>
                      <Button variant="secondary" disabled>
                        Completed ✓
                      </Button>

                      <Button
                        variant="ghost"
                        onClick={() => onDeleteGoal(g)}
                        disabled={busy}
                        className="text-rose-300 hover:text-rose-200 hover:bg-rose-500/10"
                      >
                        Delete
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="secondary"
                      onClick={() => openAddEntry(g.id)}
                    >
                      + Add savings
                    </Button>
                  )}
                </div>
              </Card>
            );
          })
        )}
      </div>

      {/* Create goal */}
      <Modal open={open} title="Create goal" onClose={() => setOpen(false)}>
        <GoalForm onCancel={() => setOpen(false)} onSubmit={createGoal} />
        {busy ? (
          <div className="mt-3 text-xs text-white/40">Saving…</div>
        ) : null}
      </Modal>

      {/* Add entry */}
      <Modal
        open={entryOpen}
        title={entryGoalCompleted ? "Goal completed" : "Add savings"}
        onClose={() => setEntryOpen(false)}
      >
        <div className="space-y-3">
          {entryGoal ? (
            <div className="rounded-xl border border-purple-800/20 bg-brand-900/30 p-3">
              <div className="text-sm font-semibold">{entryGoal.name}</div>
              <div className="mt-1 text-xs text-white/50">
                {formatMoney(entryGoalTotal)} /{" "}
                {formatMoney(entryGoal.targetAmount)}
              </div>
            </div>
          ) : null}

          {entryGoalCompleted ? (
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">
              🎉 This goal is already completed. Nice work!
            </div>
          ) : (
            <>
              <div className="text-sm text-white/60">Amount</div>
              <Input
                type="number"
                value={entryAmount}
                onChange={(e) => setEntryAmount(e.target.value)}
                placeholder="e.g. 500"
              />

              {entryErr ? (
                <div className="rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
                  {entryErr}
                </div>
              ) : null}

              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setEntryOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={addEntry} disabled={busy}>
                  {busy ? "Adding…" : "Add"}
                </Button>
              </div>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
}
