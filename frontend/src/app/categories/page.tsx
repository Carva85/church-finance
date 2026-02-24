"use client";

import { useEffect, useMemo, useState } from "react";

import { apiFetch } from "../../lib/api";

type Category = {
  id: number;
  name: string;
  type: "income" | "expense" | "transfer" | "other";
  parentCategoryId: number | null;
  isActive: boolean;
};

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [type, setType] = useState<Category["type"]>("expense");
  const [error, setError] = useState<string | null>(null);

  const canSubmit = useMemo(() => name.trim().length > 0, [name]);

  async function refresh() {
    setError(null);
    const data = await apiFetch<Category[]>("/api/categories");
    setCategories(data);
  }

  useEffect(() => {
    refresh().catch((e) => setError(String(e)));
  }, []);

  async function onCreate() {
    if (!canSubmit) return;
    setError(null);
    await apiFetch<Category>("/api/categories", {
      method: "POST",
      body: JSON.stringify({ name, type })
    });
    setName("");
    await refresh();
  }

  return (
    <main style={{ padding: "2rem", fontFamily: "system-ui" }}>
      <h1>Categories</h1>
      <p>Configurable income/expense categories used for classification.</p>

      {error ? (
        <p style={{ color: "crimson", whiteSpace: "pre-wrap" }}>{error}</p>
      ) : null}

      <section style={{ display: "grid", gap: "0.75rem", maxWidth: 520 }}>
        <h2 style={{ marginBottom: 0 }}>New category</h2>
        <label>
          Name
          <br />
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{ width: "100%" }}
          />
        </label>

        <label>
          Type
          <br />
          <select value={type} onChange={(e) => setType(e.target.value as Category["type"])}>
            <option value="income">income</option>
            <option value="expense">expense</option>
            <option value="transfer">transfer</option>
            <option value="other">other</option>
          </select>
        </label>

        <button onClick={onCreate} disabled={!canSubmit}>
          Create
        </button>
      </section>

      <hr style={{ margin: "2rem 0" }} />

      <h2>Existing categories</h2>
      <ul>
        {categories.map((c) => (
          <li key={c.id}>
            #{c.id} {c.name} ({c.type}) {c.isActive ? "" : "(inactive)"}
          </li>
        ))}
      </ul>
    </main>
  );
}

