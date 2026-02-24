"use client";

import { useEffect, useMemo, useState } from "react";

import { apiFetch } from "../../lib/api";

type Person = {
  id: number;
  firstName: string;
  lastName: string;
  email: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  isMember: boolean;
};

export default function ContributorsPage() {
  const [people, setPeople] = useState<Person[]>([]);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [isMember, setIsMember] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = useMemo(() => firstName.trim() && lastName.trim(), [firstName, lastName]);

  async function refresh() {
    setError(null);
    const data = await apiFetch<Person[]>("/api/people");
    setPeople(data);
  }

  useEffect(() => {
    refresh().catch((e) => setError(String(e)));
  }, []);

  async function onCreate() {
    if (!canSubmit) return;
    setError(null);
    await apiFetch<Person>("/api/people", {
      method: "POST",
      body: JSON.stringify({
        firstName,
        lastName,
        email: email.trim() ? email : null,
        addressLine1: addressLine1.trim() ? addressLine1 : null,
        city: city.trim() ? city : null,
        state: state.trim() ? state : null,
        postalCode: postalCode.trim() ? postalCode : null,
        isMember
      })
    });
    setFirstName("");
    setLastName("");
    setEmail("");
    setAddressLine1("");
    setCity("");
    setState("");
    setPostalCode("");
    setIsMember(false);
    await refresh();
  }

  return (
    <main style={{ padding: "2rem", fontFamily: "system-ui" }}>
      <h1>Contributors</h1>
      <p>People/donors used for year-end contribution letters.</p>

      {error ? (
        <p style={{ color: "crimson", whiteSpace: "pre-wrap" }}>{error}</p>
      ) : null}

      <section style={{ display: "grid", gap: "0.75rem", maxWidth: 820 }}>
        <h2 style={{ marginBottom: 0 }}>New contributor</h2>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
          <label>
            First name
            <br />
            <input value={firstName} onChange={(e) => setFirstName(e.target.value)} />
          </label>
          <label>
            Last name
            <br />
            <input value={lastName} onChange={(e) => setLastName(e.target.value)} />
          </label>
        </div>

        <label>
          Email (optional)
          <br />
          <input value={email} onChange={(e) => setEmail(e.target.value)} style={{ width: "100%" }} />
        </label>

        <label>
          Address line 1 (optional)
          <br />
          <input value={addressLine1} onChange={(e) => setAddressLine1(e.target.value)} style={{ width: "100%" }} />
        </label>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.75rem" }}>
          <label>
            City
            <br />
            <input value={city} onChange={(e) => setCity(e.target.value)} />
          </label>
          <label>
            State
            <br />
            <input value={state} onChange={(e) => setState(e.target.value)} />
          </label>
          <label>
            Postal code
            <br />
            <input value={postalCode} onChange={(e) => setPostalCode(e.target.value)} />
          </label>
        </div>

        <label>
          <input type="checkbox" checked={isMember} onChange={(e) => setIsMember(e.target.checked)} /> Member
        </label>

        <button onClick={onCreate} disabled={!canSubmit}>
          Create
        </button>
      </section>

      <hr style={{ margin: "2rem 0" }} />

      <h2>Existing contributors</h2>
      <ul style={{ display: "grid", gap: "0.5rem" }}>
        {people.map((p) => (
          <li key={p.id}>
            #{p.id} {p.firstName} {p.lastName}
            {p.email ? ` (${p.email})` : ""}
          </li>
        ))}
      </ul>
    </main>
  );
}

