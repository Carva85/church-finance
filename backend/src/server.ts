import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import { accountsRouter } from "./routes/accounts";
import { bankImportsRouter } from "./routes/bankImports";
import { categoriesRouter } from "./routes/categories";
import { contributionsRouter } from "./routes/contributions";
import { fundsRouter } from "./routes/funds";
import { peopleRouter } from "./routes/people";
import { rulesRouter } from "./routes/rules";
import { receiptsRouter } from "./routes/receipts";
import { reportsRouter } from "./routes/reports";
import { transactionsRouter } from "./routes/transactions";
import { usersRouter } from "./routes/users";
import { errorMiddleware } from "./lib/http";

dotenv.config();

const app = express();
const port = process.env.PORT || 4000;

app.use(
  cors({
    origin: true,
    credentials: true
  })
);
app.use(express.json());
app.use("/uploads", express.static("uploads"));

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/accounts", accountsRouter);
app.use("/api/bank-imports", bankImportsRouter);
app.use("/api/categories", categoriesRouter);
app.use("/api/contributions", contributionsRouter);
app.use("/api/funds", fundsRouter);
app.use("/api/people", peopleRouter);
app.use("/api/receipts", receiptsRouter);
app.use("/api/reports", reportsRouter);
app.use("/api/rules", rulesRouter);
app.use("/api/transactions", transactionsRouter);
app.use("/api/users", usersRouter);

app.use(errorMiddleware);

app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`Backend server listening on port ${port}`);
});
