import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const players = sqliteTable("players", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  handle: text("handle").notNull().unique(),
  city: text("city").notNull(),
  country: text("country").notNull(),
  level: integer("level").notNull().default(1),
  points: integer("points").notNull().default(0),
  wins: integer("wins").notNull().default(0),
  gamesPlayed: integer("games_played").notNull().default(0),
  unlockTier: text("unlock_tier").notNull().default("first_free"),
});

export const gameRooms = sqliteTable("game_rooms", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  code: text("code").notNull().unique(),
  title: text("title").notNull(),
  theme: text("theme").notNull(),
  visibility: text("visibility").notNull(),
  hostName: text("host_name").notNull(),
  hostMode: text("host_mode").notNull().default("random"),
  status: text("status").notNull().default("waiting"),
  maxPlayers: integer("max_players").notNull().default(50),
  playerCount: integer("player_count").notNull().default(0),
  calledNumbers: text("called_numbers").notNull().default("[]"),
});

export const unlockPlans = sqliteTable("unlock_plans", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  key: text("key").notNull().unique(),
  name: text("name").notNull(),
  durationDays: integer("duration_days").notNull(),
  gamesUnlocked: integer("games_unlocked").notNull(),
  priceLabel: text("price_label").notNull(),
  benefits: text("benefits").notNull(),
});

export const insertPlayerSchema = createInsertSchema(players).omit({ id: true });
export const insertGameRoomSchema = createInsertSchema(gameRooms).omit({ id: true });
export const insertUnlockPlanSchema = createInsertSchema(unlockPlans).omit({ id: true });

export type InsertPlayer = z.infer<typeof insertPlayerSchema>;
export type Player = typeof players.$inferSelect;
export type InsertGameRoom = z.infer<typeof insertGameRoomSchema>;
export type GameRoom = typeof gameRooms.$inferSelect;
export type InsertUnlockPlan = z.infer<typeof insertUnlockPlanSchema>;
export type UnlockPlan = typeof unlockPlans.$inferSelect;

export const hostModeSchema = z.enum(["random", "manual"]);
export const roomVisibilitySchema = z.enum(["public", "private"]);
