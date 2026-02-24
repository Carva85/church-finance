import { Router } from "express";
import { z } from "zod";

import { prisma } from "../db";
import { asyncHandler, HttpError } from "../lib/http";

export const fundsRouter = Router();

const fundCreateSchema = z.object({
  name: z.string().min(1),
  code: z.string().min(1),
  description: z.string().nullable().optional(),
  isActive: z.boolean().optional()
});

const fundUpdateSchema = fundCreateSchema.partial();

fundsRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const funds = await prisma.fund.findMany({ orderBy: [{ name: "asc" }] });
    res.json(funds);
  })
);

fundsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const input = fundCreateSchema.parse(req.body);
    const fund = await prisma.fund.create({ data: input });
    res.status(201).json(fund);
  })
);

fundsRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) throw new HttpError(400, "Invalid id");
    const fund = await prisma.fund.findUnique({ where: { id } });
    if (!fund) throw new HttpError(404, "Fund not found");
    res.json(fund);
  })
);

fundsRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) throw new HttpError(400, "Invalid id");
    const input = fundUpdateSchema.parse(req.body);

    try {
      const fund = await prisma.fund.update({ where: { id }, data: input });
      res.json(fund);
    } catch (e) {
      throw new HttpError(404, "Fund not found", e);
    }
  })
);

fundsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) throw new HttpError(400, "Invalid id");
    try {
      await prisma.fund.delete({ where: { id } });
    } catch {
      throw new HttpError(404, "Fund not found");
    }
    res.status(204).send();
  })
);

