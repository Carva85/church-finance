"use client";

import type { FC } from "react";

const HomePage: FC = () => {
  return (
    <main style={{ padding: "2rem", fontFamily: "system-ui" }}>
      <h1>Church Finance Dashboard</h1>
      <p>
        This is the generic system for tracking incomes, expenses, receipts, and
        contributions.
      </p>
      <nav style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
        <a href="/accounts">Accounts</a>
        <a href="/bank-import">Bank Import</a>
        <a href="/categories">Categories</a>
        <a href="/funds">Funds</a>
        <a href="/receipts">Receipts</a>
        <a href="/receipts-review">Receipts Review</a>
        <a href="/rules">Rules</a>
        <a href="/transactions">Transactions</a>
        <a href="/contributors">Contributors</a>
        <a href="/contributions">Contributions</a>
        <a href="/irs-letters">IRS Letters</a>
        <a href="/users">Users</a>
      </nav>
      <hr style={{ margin: "1.5rem 0" }} />
      <ul>
        <li>Manage accounts, categories, and funds.</li>
        <li>Import bank statements and classify transactions.</li>
        <li>Submit and review receipts.</li>
        <li>Generate yearly contribution letters.</li>
      </ul>
    </main>
  );
};

export default HomePage;
