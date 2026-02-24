"use client";

import { useEffect, useMemo, useState } from "react";

import { apiFetch } from "../../lib/api";

type User = { id: number; name: string; email: string; role: "admin" | "finance" | "viewer" };

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<User["role"]>("viewer");
  const [error, setError] = useState<string | null>(null);

  const canSubmit = useMemo(
    () => name.trim().length > 0 && email.trim().length > 0 && password.length >= 8,
    [name, email, password]
  );

  async function refresh() {
    setError(null);
    const data = await apiFetch<User[]>("/api/users");
    setUsers(data);
  }

  useEffect(() => {
    refresh().catch((e) => setError(String(e)));
  }, []);

  async function onCreate() {
    if (!canSubmit) return;
    setError(null);
    await apiFetch<User>("/api/users", {
      method: "POST",
      body: JSON.stringify({ name, email, password, role })
    });
    setName("");
    setEmail("");
    setPassword("");
    await refresh();
  }

  return (
    <main style={{ padding: "2rem", fontFamily: "system-ui" }}>
      <h1>Users</h1>
      <p>Basic user records (for receipt submitter and permissions later).</p>

      {error ? (
        <p style={{ color: "crimson", whiteSpace: "pre-wrap" }}>{error}</p>
      ) : null}

      <section style={{ display: "grid", gap: "0.75rem", maxWidth: 560 }}>
        <h2 style={{ marginBottom: 0 }}>New user</h2>
        <label>
          Name
          <br />
          <input value={name} onChange={(e) => setName(e.target.value)} style={{ width: "100%" }} />
        </label>
        <label>
          Email
          <br />
          <input value={email} onChange={(e) => setEmail(e.target.value)} style={{ width: "100%" }} />
        </label>
        <label>
          Password (min 8 chars)
          <br />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <label>
          Role
          <br />
          <select value={role} onChange={(e) => setRole(e.target.value as User["role"])}>
            <option value="viewer">viewer</option>
            <option value="finance">finance</option>
            <option value="admin">admin</option>
          </select>
        </label>
        <button onClick={onCreate} disabled={!canSubmit}>
          Create
        </button>
      </section>

      <hr style={{ margin: "2rem 0" }} />
      <h2>Existing users</h2>
      <ul>
        {users.map((u) => (
          <li key={u.id}>
            #{u.id} {u.name} ({u.email}) [{u.role}]
          </li>
        ))}
      </ul>
    </main>
  );
}

