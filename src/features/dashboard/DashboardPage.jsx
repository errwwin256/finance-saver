import { useEffect, useMemo, useState } from "react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import { formatMoney, toISODate } from "../../lib/format.js";
import {
  getAllCategories,
  getMonthlyCategoryBreakdown,
  getMonthlySummaryByMonth,
} from "../../db/queries.js";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";

function prevMonth(yyyyMm) {
  // yyyy-mm
  const [y, m] = yyyyMm.split("-").map(Number);
  const d = new Date(y, m - 1, 1);
  d.setMonth(d.getMonth() - 1);
  const yy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${yy}-${mm}`;
}

function pctChange(current, previous) {
  const c = Number(current || 0);
  const p = Number(previous || 0);
  if (p === 0 && c === 0) return 0;
  if (p === 0) return 100; // from 0 to something
  return ((c - p) / p) * 100;
}

function nicePct(n) {
  const v = Number(n || 0);
  const sign = v > 0 ? "+" : "";
  return `${sign}${v.toFixed(0)}%`;
}

function monthLabel(yyyyMm) {
  const [y, m] = yyyyMm.split("-").map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString("en-PH", { year: "numeric", month: "long" });
}

export default function DashboardPage() {
  const thisMonth = useMemo(() => toISODate().slice(0, 7), []);
  const lastMonth = useMemo(() => prevMonth(thisMonth), [thisMonth]);

  const [cats, setCats] = useState([]);
  const [thisSum, setThisSum] = useState({
    income: 0,
    expense: 0,
    net: 0,
    count: 0,
    tx: [],
  });
  const [lastSum, setLastSum] = useState({
    income: 0,
    expense: 0,
    net: 0,
    count: 0,
    tx: [],
  });

  const [expenseTrend, setExpenseTrend] = useState([]); // [{day, amount}]
  const [categoryBars, setCategoryBars] = useState([]); // [{name, total}]

  useEffect(() => {
    async function load() {
      const [allCats, a, b] = await Promise.all([
        getAllCategories(),
        getMonthlySummaryByMonth(thisMonth),
        getMonthlySummaryByMonth(lastMonth),
      ]);

      setCats(allCats);
      setThisSum(a);
      setLastSum(b);

      // Trend: daily expense totals for this month
      const byDay = new Map(); // "01" -> total
      for (const t of a.tx) {
        if (t.type !== "expense") continue;
        const day = String(t.date?.slice(8, 10) || "");
        byDay.set(day, (byDay.get(day) || 0) + Number(t.amount || 0));
      }

      // Build days 01..31 (but only include existing days for cleaner chart)
      const trend = Array.from(byDay.entries())
        .map(([day, amount]) => ({ day, amount }))
        .sort((x, y) => x.day.localeCompare(y.day));
      setExpenseTrend(trend);

      // Category breakdown (expense only)
      const totalsMap = await getMonthlyCategoryBreakdown(thisMonth);

      const nameById = new Map();
      for (const c of allCats) nameById.set(c.id, c.name);

      const bars = Array.from(totalsMap.entries())
        .map(([catId, total]) => ({
          name:
            catId === "uncat"
              ? "Uncategorized"
              : nameById.get(catId) || "Unknown",
          total,
        }))
        .sort((x, y) => y.total - x.total)
        .slice(0, 8); // top 8

      setCategoryBars(bars);
    }

    load();
  }, [thisMonth, lastMonth]);

  const incomePct = pctChange(thisSum.income, lastSum.income);
  const expensePct = pctChange(thisSum.expense, lastSum.expense);
  const netPct = pctChange(thisSum.net, lastSum.net);

  const incomeTone = incomePct >= 0 ? "green" : "red";
  const expenseTone = expensePct <= 0 ? "green" : "red"; // lower expense is good
  const netTone = netPct >= 0 ? "green" : "red";

  // Simple tooltip formatter
  const moneyTooltip = (value) => formatMoney(value);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold">Dashboard</h2>
          <p className="mt-1 text-sm text-white/50">
            {monthLabel(thisMonth)} vs {monthLabel(lastMonth)}
          </p>
        </div>
        <div className="text-xs text-white/40">
          Local only • Saved in IndexedDB
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <div className="text-sm text-white/50">Income (this month)</div>
          <div className="mt-2 text-2xl font-bold">
            {formatMoney(thisSum.income)}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <Badge tone={incomeTone}>{nicePct(incomePct)} vs last month</Badge>
            <span className="text-xs text-white/40">
              {formatMoney(lastSum.income)} last
            </span>
          </div>
        </Card>

        <Card>
          <div className="text-sm text-white/50">Expenses (this month)</div>
          <div className="mt-2 text-2xl font-bold">
            {formatMoney(thisSum.expense)}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <Badge tone={expenseTone}>
              {nicePct(expensePct)} vs last month
            </Badge>
            <span className="text-xs text-white/40">
              {formatMoney(lastSum.expense)} last
            </span>
          </div>
        </Card>

        <Card>
          <div className="text-sm text-white/50">Net (this month)</div>
          <div className="mt-2 text-2xl font-bold">
            {formatMoney(thisSum.net)}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <Badge tone={netTone}>{nicePct(netPct)} vs last month</Badge>
            <span className="text-xs text-white/40">
              {formatMoney(lastSum.net)} last
            </span>
          </div>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Expense Trend */}
        <Card>
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Expense trend</h3>
            <span className="text-xs text-white/40">Daily totals</span>
          </div>

          <div className="mt-4 h-64">
            {expenseTrend.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-white/50">
                No expense data for this month yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={expenseTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis
                    tickFormatter={(v) =>
                      v >= 1000 ? `${Math.round(v / 1000)}k` : v
                    }
                  />
                  <Tooltip formatter={moneyTooltip} />
                  <Line
                    type="monotone"
                    dataKey="amount"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        {/* Category Breakdown */}
        <Card>
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Top categories</h3>
            <span className="text-xs text-white/40">Expenses only</span>
          </div>

          <div className="mt-4 h-64">
            {categoryBars.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-white/50">
                No category data yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryBars}
                  layout="vertical"
                  margin={{ left: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    type="number"
                    tickFormatter={(v) =>
                      v >= 1000 ? `${Math.round(v / 1000)}k` : v
                    }
                  />
                  <YAxis type="category" dataKey="name" width={110} />
                  <Tooltip formatter={moneyTooltip} />
                  <Bar dataKey="total" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      {/* Quick insights */}
      <Card>
        <h3 className="text-lg font-semibold">Quick insights</h3>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-purple-800/20 bg-brand-800/30 p-3">
            <div className="text-xs text-white/50">Transactions</div>
            <div className="mt-1 text-lg font-semibold">{thisSum.count}</div>
          </div>
          <div className="rounded-xl border border-purple-800/20 bg-brand-800/30 p-3">
            <div className="text-xs text-white/50">Average expense</div>
            <div className="mt-1 text-lg font-semibold">
              {formatMoney(
                thisSum.count
                  ? Math.round(
                      thisSum.expense /
                        Math.max(
                          1,
                          thisSum.tx.filter((t) => t.type === "expense").length,
                        ),
                    )
                  : 0,
              )}
            </div>
          </div>
          <div className="rounded-xl border border-purple-800/20 bg-brand-800/30 p-3">
            <div className="text-xs text-white/50">Savings rate</div>
            <div className="mt-1 text-lg font-semibold">
              {thisSum.income > 0
                ? `${Math.round(((thisSum.income - thisSum.expense) / thisSum.income) * 100)}%`
                : "—"}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
