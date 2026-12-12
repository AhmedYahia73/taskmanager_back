// src/services/overTimeRequestService.ts

import { db } from "../models/db";
import { overTimeRequests, users } from "../models/schema";
import { and, count, desc, eq, gte, lte, ne, SQL } from "drizzle-orm";
import { notifyAdmins, notifyUser } from "./notificationService";

export type OverTimeStatus = "pending" | "approve" | "reject";
export type OverTimeFilterStatus = "pending" | "history" | "approve" | "reject" | "all";

interface ListParams {
  userId?: string;
  status?: OverTimeFilterStatus;
  page?: number;
  limit?: number;
}

const formatDateStr = (dateVal: Date | string): string => {
  if (dateVal instanceof Date) {
    return dateVal.toISOString().split("T")[0];
  }
  return String(dateVal).split("T")[0];
};

export const listOverTimeRequests = async ({
  userId,
  status = "pending",
  page = 1,
  limit = 10,
}: ListParams) => {
  const offset = (page - 1) * limit;
  const conditions: SQL[] = [];

  if (userId) {
    conditions.push(eq(overTimeRequests.userId, userId));
  }

  if (status === "pending") {
    conditions.push(eq(overTimeRequests.status, "pending"));
  } else if (status === "history") {
    conditions.push(ne(overTimeRequests.status, "pending"));
  } else if (status === "approve" || status === "reject") {
    conditions.push(eq(overTimeRequests.status, status));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const userScopeClause = userId ? eq(overTimeRequests.userId, userId) : undefined;
  const pendingCountClause = userScopeClause
    ? and(userScopeClause, eq(overTimeRequests.status, "pending"))
    : eq(overTimeRequests.status, "pending");
  const historyCountClause = userScopeClause
    ? and(userScopeClause, ne(overTimeRequests.status, "pending"))
    : ne(overTimeRequests.status, "pending");

  const [records, [{ total }], [{ pendingCount }], [{ historyCount }]] = await Promise.all([
    db
      .select({
        id: overTimeRequests.id,
        userId: overTimeRequests.userId,
        date: overTimeRequests.date,
        status: overTimeRequests.status,
        createdAt: overTimeRequests.createdAt,
        updatedAt: overTimeRequests.updatedAt,
        user: {
          id: users.id,
          name: users.name,
          phone: users.phone,
          image: users.image,
          role: users.role,
        },
      })
      .from(overTimeRequests)
      .innerJoin(users, eq(overTimeRequests.userId, users.id))
      .where(whereClause)
      .orderBy(desc(overTimeRequests.date), desc(overTimeRequests.createdAt))
      .limit(limit)
      .offset(offset),
    db.select({ total: count() }).from(overTimeRequests).where(whereClause),
    db.select({ pendingCount: count() }).from(overTimeRequests).where(pendingCountClause),
    db.select({ historyCount: count() }).from(overTimeRequests).where(historyCountClause),
  ]);

  return {
    data: records,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
    counts: {
      pending: pendingCount,
      history: historyCount,
    },
  };
};

export const createOverTimeRequest = async ({
  userId,
  date,
  status = "pending",
  notifyAdminFlag = false,
}: {
  userId: string;
  date: string;
  status?: OverTimeStatus;
  notifyAdminFlag?: boolean;
}) => {
  await db.insert(overTimeRequests).values({
    userId,
    date: new Date(date),
    status,
  });

  if (notifyAdminFlag) {
    const [u] = await db
      .select({ name: users.name })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    const userName = u?.name || "Employee";

    await notifyAdmins({
      type: "over_time_request",
      link: "/admin/over-time-requests",
      description: `${userName} submitted an overtime request for ${date}`,
    });
  }
};

export const updateOverTimeRequestByUser = async ({
  id,
  requesterId,
  date,
}: {
  id: string;
  requesterId: string;
  date: string;
}) => {
  const [existing] = await db
    .select()
    .from(overTimeRequests)
    .where(eq(overTimeRequests.id, id))
    .limit(1);

  if (!existing) return { error: "not_found" as const };
  if (existing.userId !== requesterId) return { error: "forbidden" as const };
  if (existing.status !== "pending") return { error: "not_pending" as const };

  await db
    .update(overTimeRequests)
    .set({ date: new Date(date) })
    .where(eq(overTimeRequests.id, id));

  return { error: null };
};

export const updateOverTimeRequestByAdmin = async ({
  id,
  userId,
  date,
  status,
}: {
  id: string;
  userId?: string;
  date?: string;
  status?: OverTimeStatus;
}) => {
  const [existing] = await db
    .select()
    .from(overTimeRequests)
    .where(eq(overTimeRequests.id, id))
    .limit(1);

  if (!existing) return { error: "not_found" as const };

  const updateData: { userId?: string; date?: Date; status?: OverTimeStatus } = {};
  if (userId !== undefined) updateData.userId = userId;
  if (date !== undefined) updateData.date = new Date(date);
  if (status !== undefined) updateData.status = status;

  if (Object.keys(updateData).length === 0) {
    return { error: "no_fields" as const };
  }

  await db
    .update(overTimeRequests)
    .set(updateData)
    .where(eq(overTimeRequests.id, id));

  const targetUserId = userId || existing.userId;
  const targetDate = date || formatDateStr(existing.date);

  if (status && status !== existing.status && (status === "approve" || status === "reject")) {
    await notifyUser(targetUserId, {
      type: "over_time_request_status",
      description: `Your overtime request for ${targetDate} has been ${status === "approve" ? "approved" : "rejected"}.`,
      link: "/admin/my-hrm",
    });
  }

  return { error: null };
};

export const updateOverTimeStatusByAdmin = async ({
  id,
  status,
}: {
  id: string;
  status: OverTimeStatus;
}) => {
  const [existing] = await db
    .select()
    .from(overTimeRequests)
    .where(eq(overTimeRequests.id, id))
    .limit(1);

  if (!existing) return { error: "not_found" as const };

  await db
    .update(overTimeRequests)
    .set({ status })
    .where(eq(overTimeRequests.id, id));

  if (status === "approve" || status === "reject") {
    const dateStr = formatDateStr(existing.date);
    await notifyUser(existing.userId, {
      type: "over_time_request_status",
      description: `Your overtime request for ${dateStr} has been ${status === "approve" ? "approved" : "rejected"}.`,
      link: "/admin/my-hrm",
    });
  }

  return { error: null };
};

export const deletePendingOverTimeRequest = async ({
  id,
  requesterId,
  isAdmin,
}: {
  id: string;
  requesterId: string;
  isAdmin: boolean;
}) => {
  const [existing] = await db
    .select()
    .from(overTimeRequests)
    .where(eq(overTimeRequests.id, id))
    .limit(1);

  if (!existing) return { error: "not_found" as const };
  if (!isAdmin && existing.userId !== requesterId) return { error: "forbidden" as const };
  if (existing.status !== "pending") return { error: "not_pending" as const };

  await db.delete(overTimeRequests).where(eq(overTimeRequests.id, id));
  return { error: null };
};

export const getApprovedOverTimeDatesSet = async (
  userId: string,
  fromDate: Date,
  toDate: Date
): Promise<Set<string>> => {
  const rows = await db
    .select({ date: overTimeRequests.date })
    .from(overTimeRequests)
    .where(
      and(
        eq(overTimeRequests.userId, userId),
        gte(overTimeRequests.date, fromDate),
        lte(overTimeRequests.date, toDate),
        eq(overTimeRequests.status, "approve")
      )
    );

  const dates = new Set<string>();
  for (const r of rows) {
    if (r.date instanceof Date) {
      const pad = (n: number) => n.toString().padStart(2, "0");
      dates.add(`${r.date.getFullYear()}-${pad(r.date.getMonth() + 1)}-${pad(r.date.getDate())}`);
    } else if (r.date) {
      dates.add(String(r.date).split("T")[0]);
    }
  }
  return dates;
};
