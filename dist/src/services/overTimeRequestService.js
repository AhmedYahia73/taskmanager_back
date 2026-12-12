"use strict";
// src/services/overTimeRequestService.ts
Object.defineProperty(exports, "__esModule", { value: true });
exports.getApprovedOverTimeDatesSet = exports.deletePendingOverTimeRequest = exports.updateOverTimeStatusByAdmin = exports.updateOverTimeRequestByAdmin = exports.updateOverTimeRequestByUser = exports.createOverTimeRequest = exports.listOverTimeRequests = void 0;
const db_1 = require("../models/db");
const schema_1 = require("../models/schema");
const drizzle_orm_1 = require("drizzle-orm");
const notificationService_1 = require("./notificationService");
const formatDateStr = (dateVal) => {
    if (dateVal instanceof Date) {
        return dateVal.toISOString().split("T")[0];
    }
    return String(dateVal).split("T")[0];
};
const listOverTimeRequests = async ({ userId, status = "pending", page = 1, limit = 10, }) => {
    const offset = (page - 1) * limit;
    const conditions = [];
    if (userId) {
        conditions.push((0, drizzle_orm_1.eq)(schema_1.overTimeRequests.userId, userId));
    }
    if (status === "pending") {
        conditions.push((0, drizzle_orm_1.eq)(schema_1.overTimeRequests.status, "pending"));
    }
    else if (status === "history") {
        conditions.push((0, drizzle_orm_1.ne)(schema_1.overTimeRequests.status, "pending"));
    }
    else if (status === "approve" || status === "reject") {
        conditions.push((0, drizzle_orm_1.eq)(schema_1.overTimeRequests.status, status));
    }
    const whereClause = conditions.length > 0 ? (0, drizzle_orm_1.and)(...conditions) : undefined;
    const userScopeClause = userId ? (0, drizzle_orm_1.eq)(schema_1.overTimeRequests.userId, userId) : undefined;
    const pendingCountClause = userScopeClause
        ? (0, drizzle_orm_1.and)(userScopeClause, (0, drizzle_orm_1.eq)(schema_1.overTimeRequests.status, "pending"))
        : (0, drizzle_orm_1.eq)(schema_1.overTimeRequests.status, "pending");
    const historyCountClause = userScopeClause
        ? (0, drizzle_orm_1.and)(userScopeClause, (0, drizzle_orm_1.ne)(schema_1.overTimeRequests.status, "pending"))
        : (0, drizzle_orm_1.ne)(schema_1.overTimeRequests.status, "pending");
    const [records, [{ total }], [{ pendingCount }], [{ historyCount }]] = await Promise.all([
        db_1.db
            .select({
            id: schema_1.overTimeRequests.id,
            userId: schema_1.overTimeRequests.userId,
            date: schema_1.overTimeRequests.date,
            status: schema_1.overTimeRequests.status,
            createdAt: schema_1.overTimeRequests.createdAt,
            updatedAt: schema_1.overTimeRequests.updatedAt,
            user: {
                id: schema_1.users.id,
                name: schema_1.users.name,
                phone: schema_1.users.phone,
                image: schema_1.users.image,
                role: schema_1.users.role,
            },
        })
            .from(schema_1.overTimeRequests)
            .innerJoin(schema_1.users, (0, drizzle_orm_1.eq)(schema_1.overTimeRequests.userId, schema_1.users.id))
            .where(whereClause)
            .orderBy((0, drizzle_orm_1.desc)(schema_1.overTimeRequests.date), (0, drizzle_orm_1.desc)(schema_1.overTimeRequests.createdAt))
            .limit(limit)
            .offset(offset),
        db_1.db.select({ total: (0, drizzle_orm_1.count)() }).from(schema_1.overTimeRequests).where(whereClause),
        db_1.db.select({ pendingCount: (0, drizzle_orm_1.count)() }).from(schema_1.overTimeRequests).where(pendingCountClause),
        db_1.db.select({ historyCount: (0, drizzle_orm_1.count)() }).from(schema_1.overTimeRequests).where(historyCountClause),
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
exports.listOverTimeRequests = listOverTimeRequests;
const createOverTimeRequest = async ({ userId, date, status = "pending", notifyAdminFlag = false, }) => {
    await db_1.db.insert(schema_1.overTimeRequests).values({
        userId,
        date: new Date(date),
        status,
    });
    if (notifyAdminFlag) {
        const [u] = await db_1.db
            .select({ name: schema_1.users.name })
            .from(schema_1.users)
            .where((0, drizzle_orm_1.eq)(schema_1.users.id, userId))
            .limit(1);
        const userName = u?.name || "Employee";
        await (0, notificationService_1.notifyAdmins)({
            type: "over_time_request",
            link: "/admin/over-time-requests",
            description: `${userName} submitted an overtime request for ${date}`,
        });
    }
};
exports.createOverTimeRequest = createOverTimeRequest;
const updateOverTimeRequestByUser = async ({ id, requesterId, date, }) => {
    const [existing] = await db_1.db
        .select()
        .from(schema_1.overTimeRequests)
        .where((0, drizzle_orm_1.eq)(schema_1.overTimeRequests.id, id))
        .limit(1);
    if (!existing)
        return { error: "not_found" };
    if (existing.userId !== requesterId)
        return { error: "forbidden" };
    if (existing.status !== "pending")
        return { error: "not_pending" };
    await db_1.db
        .update(schema_1.overTimeRequests)
        .set({ date: new Date(date) })
        .where((0, drizzle_orm_1.eq)(schema_1.overTimeRequests.id, id));
    return { error: null };
};
exports.updateOverTimeRequestByUser = updateOverTimeRequestByUser;
const updateOverTimeRequestByAdmin = async ({ id, userId, date, status, }) => {
    const [existing] = await db_1.db
        .select()
        .from(schema_1.overTimeRequests)
        .where((0, drizzle_orm_1.eq)(schema_1.overTimeRequests.id, id))
        .limit(1);
    if (!existing)
        return { error: "not_found" };
    const updateData = {};
    if (userId !== undefined)
        updateData.userId = userId;
    if (date !== undefined)
        updateData.date = new Date(date);
    if (status !== undefined)
        updateData.status = status;
    if (Object.keys(updateData).length === 0) {
        return { error: "no_fields" };
    }
    await db_1.db
        .update(schema_1.overTimeRequests)
        .set(updateData)
        .where((0, drizzle_orm_1.eq)(schema_1.overTimeRequests.id, id));
    const targetUserId = userId || existing.userId;
    const targetDate = date || formatDateStr(existing.date);
    if (status && status !== existing.status && (status === "approve" || status === "reject")) {
        await (0, notificationService_1.notifyUser)(targetUserId, {
            type: "over_time_request_status",
            description: `Your overtime request for ${targetDate} has been ${status === "approve" ? "approved" : "rejected"}.`,
            link: "/admin/my-hrm",
        });
    }
    return { error: null };
};
exports.updateOverTimeRequestByAdmin = updateOverTimeRequestByAdmin;
const updateOverTimeStatusByAdmin = async ({ id, status, }) => {
    const [existing] = await db_1.db
        .select()
        .from(schema_1.overTimeRequests)
        .where((0, drizzle_orm_1.eq)(schema_1.overTimeRequests.id, id))
        .limit(1);
    if (!existing)
        return { error: "not_found" };
    await db_1.db
        .update(schema_1.overTimeRequests)
        .set({ status })
        .where((0, drizzle_orm_1.eq)(schema_1.overTimeRequests.id, id));
    if (status === "approve" || status === "reject") {
        const dateStr = formatDateStr(existing.date);
        await (0, notificationService_1.notifyUser)(existing.userId, {
            type: "over_time_request_status",
            description: `Your overtime request for ${dateStr} has been ${status === "approve" ? "approved" : "rejected"}.`,
            link: "/admin/my-hrm",
        });
    }
    return { error: null };
};
exports.updateOverTimeStatusByAdmin = updateOverTimeStatusByAdmin;
const deletePendingOverTimeRequest = async ({ id, requesterId, isAdmin, }) => {
    const [existing] = await db_1.db
        .select()
        .from(schema_1.overTimeRequests)
        .where((0, drizzle_orm_1.eq)(schema_1.overTimeRequests.id, id))
        .limit(1);
    if (!existing)
        return { error: "not_found" };
    if (!isAdmin && existing.userId !== requesterId)
        return { error: "forbidden" };
    if (existing.status !== "pending")
        return { error: "not_pending" };
    await db_1.db.delete(schema_1.overTimeRequests).where((0, drizzle_orm_1.eq)(schema_1.overTimeRequests.id, id));
    return { error: null };
};
exports.deletePendingOverTimeRequest = deletePendingOverTimeRequest;
const getApprovedOverTimeDatesSet = async (userId, fromDate, toDate) => {
    const rows = await db_1.db
        .select({ date: schema_1.overTimeRequests.date })
        .from(schema_1.overTimeRequests)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.overTimeRequests.userId, userId), (0, drizzle_orm_1.gte)(schema_1.overTimeRequests.date, fromDate), (0, drizzle_orm_1.lte)(schema_1.overTimeRequests.date, toDate), (0, drizzle_orm_1.eq)(schema_1.overTimeRequests.status, "approve")));
    const dates = new Set();
    for (const r of rows) {
        if (r.date instanceof Date) {
            const pad = (n) => n.toString().padStart(2, "0");
            dates.add(`${r.date.getFullYear()}-${pad(r.date.getMonth() + 1)}-${pad(r.date.getDate())}`);
        }
        else if (r.date) {
            dates.add(String(r.date).split("T")[0]);
        }
    }
    return dates;
};
exports.getApprovedOverTimeDatesSet = getApprovedOverTimeDatesSet;
