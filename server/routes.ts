import type { Express } from "express";
import { z } from "zod";
import { insertGameRoomSchema } from "@shared/schema";
import { storage } from "./storage";

const callNumberSchema = z.object({
  mode: z.enum(["random", "manual"]),
  number: z.number().int().min(1).max(90).optional(),
});

export async function registerRoutes(app: Express): Promise<void> {
  app.get("/api/rooms", async (_req, res) => {
    const rooms = await storage.listRooms();
    res.json(rooms.map((room) => ({ ...room, calledNumbers: JSON.parse(room.calledNumbers) })));
  });

  app.get("/api/rooms/:code", async (req, res) => {
    const room = await storage.getRoom(req.params.code.toUpperCase());
    if (!room) {
      res.status(404).json({ message: "Room not found" });
      return;
    }
    res.json({ ...room, calledNumbers: JSON.parse(room.calledNumbers) });
  });

  app.post("/api/rooms", async (req, res) => {
    const parsed = insertGameRoomSchema.safeParse({
      code: req.body.code || Math.random().toString(36).slice(2, 8).toUpperCase(),
      title: req.body.title,
      theme: req.body.theme,
      visibility: req.body.visibility,
      hostName: req.body.hostName,
      hostMode: req.body.hostMode || "random",
      status: "waiting",
      maxPlayers: req.body.maxPlayers || 50,
      playerCount: 1,
      calledNumbers: "[]",
    });
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.flatten() });
      return;
    }
    try {
      const room = await storage.createRoom(parsed.data);
      res.status(201).json({ ...room, calledNumbers: JSON.parse(room.calledNumbers) });
    } catch {
      res.status(409).json({ message: "That room code is already taken" });
    }
  });

  app.post("/api/rooms/:code/call", async (req, res) => {
    const room = await storage.getRoom(req.params.code.toUpperCase());
    if (!room) {
      res.status(404).json({ message: "Room not found" });
      return;
    }
    const parsed = callNumberSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.flatten() });
      return;
    }
    const calledNumbers = JSON.parse(room.calledNumbers) as number[];
    let nextNumber = parsed.data.number;
    if (parsed.data.mode === "random") {
      const remaining = Array.from({ length: 90 }, (_, index) => index + 1).filter((n) => !calledNumbers.includes(n));
      nextNumber = remaining[Math.floor(Math.random() * remaining.length)];
    }
    if (!nextNumber || calledNumbers.includes(nextNumber)) {
      res.status(400).json({ message: "Choose a number from 1 to 90 that has not been called yet" });
      return;
    }
    const updated = await storage.updateRoomCalls(room.code, [...calledNumbers, nextNumber], parsed.data.mode);
    res.json({ ...updated, calledNumbers: updated ? JSON.parse(updated.calledNumbers) : [] });
  });

  app.get("/api/leaderboard", async (_req, res) => {
    const players = await storage.listPlayers();
    res.json(players.sort((a, b) => b.points - a.points));
  });

  app.get("/api/plans", async (_req, res) => {
    const plans = await storage.listPlans();
    res.json(plans.map((plan) => ({ ...plan, benefits: JSON.parse(plan.benefits) })));
  });

  return;
}
