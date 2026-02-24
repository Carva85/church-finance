import { Router } from "express";
import { z } from "zod";

import { prisma } from "../db";
import { asyncHandler, HttpError } from "../lib/http";
import { Direction } from "../generated/prisma/client/client";

export const rulesRouter = Router();

const ruleCreateSchema = z.object({
  pattern: z.string().min(1),
  direction: z.nativeEnum(Direction),
  defaultCategoryId: z.number().int().positive(),
  defaultFundId: z.number().int().positive().nullable().optional(),
  priority: z.number().int().optional(),
  appliesToAccountId: z.number().int().positive().nullable().optional(),
  isActive: z.boolean().optional()
});

const ruleUpdateSchema = ruleCreateSchema.partial();

rulesRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const rules = await prisma.classificationRule.findMany({
      include: {
        defaultCategory: true,
        defaultFund: true,
        appliesToAccount: true
      },
      orderBy: [{ priority: "desc" }, { id: "desc" }]
    });
    res.json(rules);
  })
);

rulesRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const input = ruleCreateSchema.parse(req.body);
    const rule = await prisma.classificationRule.create({
      data: {
        pattern: input.pattern,
        direction: input.direction,
        defaultCategoryId: input.defaultCategoryId,
        defaultFundId: input.defaultFundId ?? undefined,
        priority: input.priority ?? 0,
        appliesToAccountId: input.appliesToAccountId ?? undefined,
        isActive: input.isActive ?? true
      },
      include: { defaultCategory: true, defaultFund: true, appliesToAccount: true }
    });
    res.status(201).json(rule);
  })
);

rulesRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) throw new HttpError(400, "Invalid id");
    const input = ruleUpdateSchema.parse(req.body);

    try {
      const rule = await prisma.classificationRule.update({
        where: { id },
        data: {
          ...(input.pattern !== undefined ? { pattern: input.pattern } : {}),
          ...(input.direction !== undefined ? { direction: input.direction } : {}),
          ...(input.defaultCategoryId !== undefined
            ? { defaultCategoryId: input.defaultCategoryId }
            : {}),
          ...(input.defaultFundId !== undefined
            ? { defaultFundId: input.defaultFundId ?? null }
            : {}),
          ...(input.priority !== undefined ? { priority: input.priority } : {}),
          ...(input.appliesToAccountId !== undefined
            ? { appliesToAccountId: input.appliesToAccountId ?? null }
            : {}),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {})
        },
        include: { defaultCategory: true, defaultFund: true, appliesToAccount: true }
      });
      res.json(rule);
    } catch {
      throw new HttpError(404, "Rule not found");
    }
  })
);

rulesRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) throw new HttpError(400, "Invalid id");
    try {
      await prisma.classificationRule.delete({ where: { id } });
    } catch {
      throw new HttpError(404, "Rule not found");
    }
    res.status(204).send();
  })
);

