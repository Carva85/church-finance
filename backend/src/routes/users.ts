import { Router } from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";

import { prisma } from "../db";
import { asyncHandler, HttpError } from "../lib/http";
import { UserRole } from "../generated/prisma/client/client";

export const usersRouter = Router();

const userCreateSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.nativeEnum(UserRole).optional()
});

usersRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const users = await prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true },
      orderBy: { id: "asc" }
    });
    res.json(users);
  })
);

usersRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const input = userCreateSchema.parse(req.body);
    const passwordHash = await bcrypt.hash(input.password, 10);

    try {
      const user = await prisma.user.create({
        data: {
          name: input.name,
          email: input.email,
          passwordHash,
          role: input.role ?? UserRole.viewer
        },
        select: { id: true, name: true, email: true, role: true }
      });
      res.status(201).json(user);
    } catch (e) {
      throw new HttpError(409, "User already exists", e);
    }
  })
);

