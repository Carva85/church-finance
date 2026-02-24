"use client";

import { useEffect, useMemo, useState } from "react";

import { apiFetch } from "../../lib/api";

type Account = { id: number; name: string };
type Category = { id: number; name: string; type: "income" | "expense" | "transfer" | "other" };
type Fund = { id: number; name: string };

type Rule = {
  id: number;
  pattern: string;
  direction: "income" | "expense" | "transfer";
  priority: number;
  isActive: boolean;
  defaultCategory: Category;
  defaultFund: Fund | null;
  appliesToAccount: Account | null;
};

export default function RulesPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [funds, setFunds] = useState<Fund[]>([]);
  const [rules, setRules] = useState<Rule[]>([]);

  const [pattern, setPattern] = useState("");
  const [direction, setDirection] = useState<Rule["direction"]>("expense");
  const [defaultCategoryId, setDefaultCategoryId] = useState<number | null>(null);
  const [defaultFundId, setDefaultFundId] = useState<number | null>(null);
  const [appliesToAccountId, setAppliesToAccountId] = useState<number | null>(null);
  const [priority, setPriority] = useState<number>(100);

  const [error, setError] = useState<string | null>(null);

  const canSubmit = useMemo(
    () => pattern.trim().length > 0 && defaultCategoryId !== null,
    [pattern, defaultCategoryId]
  );

  async function refreshAll() {
    setError(null);
    const [a, c, f, r] = await Promise.all([
      apiFetch<Account[]>("/api/accounts"),
      apiFetch<Category[]>("/api/categories"),
      apiFetch<Fund[]>("/api/funds"),
      apiFetch<Rule[]>("/api/rules")
    ]);
    setAccounts(a);
    setCategories(c);
    setFunds(f);
    setRules(r);
    if (defaultCategoryId === null && c.length) setDefaultCategoryId(c[0]!.id);
  }

  useEffect(() => {
    refreshAll().catch((e) => setError(String(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onCreate() {
    if (!canSubmit || defaultCategoryId === null) return;
    setError(null);
    await apiFetch<Rule>("/api/rules", {
      method: "POST",
      body: JSON.stringify({
        pattern,
        direction,
        defaultCategoryId,
        defaultFundId,
        appliesToAccountId,
        priority
      })
    });
    setPattern("");
    await refreshAll();
  }

  return (
    <main style={{ padding: "2rem", fontFamily: "system-ui" }}>
      <h1>Classification Rules</h1>
      <p>
        Rules are applied during bank import to suggest a category/fund. Pattern can be a plain
        substring (case-insensitive) or a regex like <code>/AMZN|Amazon/i</code>.
      </p>

      {error ? (
        <p style={{ color: "crimson", whiteSpace: "pre-wrap" }}>{error}</p>
      ) : null}

      <section style={{ display: "grid", gap: "0.75rem", maxWidth: 820 }}>
        <h2 style={{ marginBottom: 0 }}>New rule</h2>

        <label>
          Pattern
          <br />
          <input
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            placeholder='e.g. "Amazon" or /AMZN|Amazon/i'
            style={{ width: "100%" }}
          />
        </label>

        <label>
          Direction
          <br />
          <select value={direction} onChange={(e) => setDirection(e.target.value as Rule["direction"])}>
            <option value="income">income</option>
            <option value="expense">expense</option>
            <option value="transfer">transfer</option>
          </select>
        </label>

        <label>
          Default category
          <br />
          <select
            value={defaultCategoryId ?? ""}
            onChange={(e) => setDefaultCategoryId(Number(e.target.value))}
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.type})
              </option>
            ))}
          </select>
        </label>

        <label>
          Default fund (optional)
          <br />
          <select
            value={defaultFundId ?? ""}
            onChange={(e) => setDefaultFundId(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">(none)</option>
            {funds.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Applies to account (optional)
          <br />
          <select
            value={appliesToAccountId ?? ""}
            onChange={(e) => setAppliesToAccountId(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">(all accounts)</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Priority (higher wins)
          <br />
          <input
            type="number"
            value={priority}
            onChange={(e) => setPriority(Number(e.target.value))}
          />
        </label>

        <button onClick={onCreate} disabled={!canSubmit}>
          Create
        </button>
      </section>

      <hr style={{ margin: "2rem 0" }} />

      <h2>Existing rules</h2>
      <ul style={{ display: "grid", gap: "0.5rem" }}>
        {rules.map((r) => (
          <li key={r.id}>
            #{r.id} {r.isActive ? "" : "(inactive)"} <code>{r.pattern}</code> → {r.defaultCategory.name}
            {r.defaultFund ? ` / ${r.defaultFund.name}` : ""} ({r.direction}, priority {r.priority})
            {r.appliesToAccount ? ` [${r.appliesToAccount.name}]` : ""}
          </li>
        ))}
      </ul>
    </main>
  );
}

