import { useMemo, useState } from "react";
import Button from "../../components/ui/Button.jsx";
import Input from "../../components/ui/Input.jsx";

function formatMoney(n) {
  const v = Number(n || 0);
  if (!Number.isFinite(v)) return "";
  return v.toLocaleString("en-PH");
}

export default function GoalForm({ onCancel, onSubmit }) {
  const [name, setName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [error, setError] = useState("");

  const parsedTarget = useMemo(() => Number(targetAmount), [targetAmount]);
  const validName = name.trim().length > 0;
  const validTarget = Number.isFinite(parsedTarget) && parsedTarget > 0;

  function submit(e) {
    e.preventDefault();
    setError("");

    if (!validName) {
      setError("Goal name is required.");
      return;
    }
    if (!validTarget) {
      setError("Target amount must be greater than 0.");
      return;
    }

    onSubmit({ name: name.trim(), targetAmount: parsedTarget });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className="text-xs text-white/60">Goal name</label>
        <Input
          className="mt-1"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Emergency fund"
        />
        <div className="mt-1 text-[11px] text-white/40">
          Short + clear (you’ll see this on your dashboard).
        </div>
      </div>

      <div>
        <label className="text-xs text-white/60">Target amount</label>
        <Input
          className="mt-1"
          type="number"
          inputMode="decimal"
          value={targetAmount}
          onChange={(e) => setTargetAmount(e.target.value)}
          placeholder="e.g. 50,000"
        />
        <div className="mt-1 flex items-center justify-between text-[11px] text-white/40">
          <span>Tip: set a realistic goal you can hit.</span>
          {validTarget ? <span>₱{formatMoney(parsedTarget)}</span> : null}
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
          {error}
        </div>
      ) : null}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={!validName || !validTarget}>
          Create
        </Button>
      </div>
    </form>
  );
}
