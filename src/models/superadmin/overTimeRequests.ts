// src/models/superadmin/overTimeRequests.ts

import {
  mysqlTable,
  mysqlEnum,
  char,
  date,
  timestamp,
} from "drizzle-orm/mysql-core";
import { sql } from "drizzle-orm";
import { users } from "./users";

export const overTimeRequests = mysqlTable("over_time_requests", {
  id: char("id", { length: 36 }).primaryKey().default(sql`(UUID())`),
  userId: char("user_id", { length: 36 })
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  date: date("date").notNull(),
  status: mysqlEnum("status", ["pending", "approve", "reject"])
    .default("pending")
    .notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
});
