"use client";

import { useEffect, useMemo, useState } from "react";

import { apiFetch } from "../../lib/api";

type Account = { id: number; name: string };
type Category = { id: number; name: string; type: "income" | "expense" | "transfer" | "other" };
type Fund = { id: number; name: string };

type Transaction = {
  id: number;
  date: string;
  amount: string;
  direction: "income" | "expense" | "transfer";
  description: string;
  status: string;
  accountId: number;
  classifications: Array<{
    id: number;
    categoryId: number;
    fundId: number | null;
    category: { id: number; name: string };
    fund: { id: number; name: string } | null;
  }>;
};

export default function TransactionsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [funds, setFunds] = useState<Fund[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const [accountId, setAccountId] = useState<number | null>(null);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState("0.00");
  const [direction, setDirection] = useState<Transaction["direction"]>("expense");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [fundId, setFundId] = useState<number | null>(null);

  const [error, setError] = useState<string | null>(null);

  const canSubmit = useMemo(() => {
    return (
      accountId !== null &&
      description.trim().length > 0 &&
      Number.isFinite(Number(amount)) &&
      Number(amount) !== 0
    );
  }, [accountId, amount, description]);

  async function refreshAll() {
    setError(null);
    const [a, c, f, t] = await Promise.all([
      apiFetch<Account[]>("/api/accounts"),
      apiFetch<Category[]>("/api/categories"),
      apiFetch<Fund[]>("/api/funds"),
      apiFetch<Transaction[]>("/api/transactions")
    ]);
    setAccounts(a);
    setCategories(c);
    setFunds(f);
    setTransactions(t);
    if (accountId === null && a.length) setAccountId(a[0]!.id);
  }

  useEffect(() => {
    refreshAll().catch((e) => setError(String(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onCreate() {
    if (!canSubmit || accountId === null) return;
    setError(null);

    await apiFetch<Transaction>("/api/transactions", {
      method: "POST",
      body: JSON.stringify({
        accountId,
        date: new Date(`${date}T00:00:00.000Z`).toISOString(),
        amount,
        direction,
        description,
        classification:
          categoryId !== null
            ? {
                categoryId,
                fundId
              }
            : undefined
      })
    });

    setDescription("");
    setAmount("0.00");
    setCategoryId(null);
    setFundId(null);
    await refreshAll();
  }

  return (
    <main style={{ padding: "2rem", fontFamily: "system-ui" }}>
      <h1>Transactions</h1>
      <p>Manual entry for incomes/expenses. (Bank import comes next.)</p>

      {error ? (
        <p style={{ color: "crimson", whiteSpace: "pre-wrap" }}>{error}</p>
      ) : null}

      <section style={{ display: "grid", gap: "0.75rem", maxWidth: 720 }}>
        <h2 style={{ marginBottom: 0 }}>New transaction</h2>

        <label>
          Account
          <br />
          <select
            value={accountId ?? ""}
            onChange={(e) => setAccountId(Number(e.target.value))}
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Date
          <br />
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>

        <label>
          Direction
          <br />
          <select
            value={direction}
            onChange={(e) => setDirection(e.target.value as Transaction["direction"])}
          >
            <option value="income">income</option>
            <option value="expense">expense</option>
            <option value="transfer">transfer</option>
          </select>
        </label>

        <label>
          Amount
          <br />
          <input value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>

        <label>
          Description
          <br />
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            style={{ width: "100%" }}
          />
        </label>

        <label>
          Category (optional)
          <br />
          <select
            value={categoryId ?? ""}
            onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">(none)</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.type})
              </option>
            ))}
          </select>
        </label>

        <label>
          Fund (optional)
          <br />
          <select
            value={fundId ?? ""}
            onChange={(e) => setFundId(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">(none)</option>
            {funds.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </label>

        <button onClick={onCreate} disabled={!canSubmit}>
          Create
        </button>
      </section>

      <hr style={{ margin: "2rem 0" }} />

      <h2>Recent transactions</h2>
      <ul style={{ display: "grid", gap: "0.5rem" }}>
        {transactions.map((t) => (
          <li key={t.id}>
            #{t.id} {new Date(t.date).toLocaleDateString()} {t.direction} ${t.amount} —{" "}
            {t.description} [{t.status}]
            {t.classifications.length ? (
              <>
                {" "}
                (Category: {t.classifications[0]!.category.name}
                {t.classifications[0]!.fund ? `, Fund: ${t.classifications[0]!.fund!.name}` : ""})
              </>
            ) : null}
          </li>
        ))}
      </ul>
    </main>
  );
}

