import { Router } from "express";
import { z } from "zod";

import { prisma } from "../db";
import { asyncHandler, HttpError } from "../lib/http";
import { AccountType } from "../generated/prisma/client/client";

export const accountsRouter = Router();

const accountCreateSchema = z.object({
  name: z.string().min(1),
  type: z.nativeEnum(AccountType),
  currency: z.string().min(3).max(3).default("USD"),
  isActive: z.boolean().optional()
});

const accountUpdateSchema = accountCreateSchema.partial();

accountsRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const accounts = await prisma.account.findMany({ orderBy: { id: "asc" } });
    res.json(accounts);
  })
);

accountsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const input = accountCreateSchema.parse(req.body);
    const account = await prisma.account.create({ data: input });
    res.status(201).json(account);
  })
);

accountsRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) throw new HttpError(400, "Invalid id");
    const account = await prisma.account.findUnique({ where: { id } });
    if (!account) throw new HttpError(404, "Account not found");
    res.json(account);
  })
);

accountsRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) throw new HttpError(400, "Invalid id");

    const input = accountUpdateSchema.parse(req.body);
    try {
      const account = await prisma.account.update({ where: { id }, data: input });
      res.json(account);
    } catch {
      throw new HttpError(404, "Account not found");
    }
  })
);

accountsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) throw new HttpError(400, "Invalid id");

    try {
      await prisma.account.delete({ where: { id } });
    } catch {
      throw new HttpError(404, "Account not found");
    }

    res.status(204).send();
  })
);

