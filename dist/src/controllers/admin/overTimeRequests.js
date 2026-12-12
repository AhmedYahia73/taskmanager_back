"use strict";
// src/controllers/admin/overTimeRequests.ts
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteAdminOverTimeRequest = exports.updateAdminOverTimeRequestStatus = exports.updateAdminOverTimeRequest = exports.addAdminOverTimeRequest = exports.getAdminOverTimeRequests = void 0;
const zod_1 = require("zod");
const response_1 = require("../../utils/response");
const overTimeRequestService_1 = require("../../services/overTimeRequestService");
const statusEnum = zod_1.z.enum(["pending", "approve", "reject"]);
const adminCreateSchema = zod_1.z.object({
    userId: zod_1.z.string().min(1).optional(),
    date: zod_1.z.string({ required_error: "Date is required" }).min(1, "Date is required"),
    status: statusEnum.optional().default("pending"),
});
const adminUpdateSchema = zod_1.z.object({
    userId: zod_1.z.string().min(1).optional(),
    date: zod_1.z.string().min(1).optional(),
    status: statusEnum.optional(),
});
const getAdminOverTimeRequests = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.max(1, parseInt(req.query.limit) || 10);
        const status = (req.query.status || "pending");
        const userId = req.query.userId || undefined;
        const result = await (0, overTimeRequestService_1.listOverTimeRequests)({ userId, status, page, limit });
        (0, response_1.SuccessResponse)(res, result, 200);
    }
    catch (error) {
        console.error("Error fetching admin overtime requests:", error);
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};
exports.getAdminOverTimeRequests = getAdminOverTimeRequests;
const addAdminOverTimeRequest = async (req, res) => {
    try {
        const parsed = await adminCreateSchema.parseAsync(req.body);
        const targetUserId = parsed.userId || req.user?.id;
        if (!targetUserId) {
            return res.status(400).json({ success: false, message: "User ID is required" });
        }
        await (0, overTimeRequestService_1.createOverTimeRequest)({
            userId: targetUserId,
            date: parsed.date,
            status: parsed.status,
            notifyAdminFlag: false,
        });
        (0, response_1.SuccessResponse)(res, { message: "Overtime request created successfully" }, 201);
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            return res.status(400).json({ success: false, message: error.errors[0]?.message || "Validation Error" });
        }
        console.error("Error creating admin overtime request:", error);
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};
exports.addAdminOverTimeRequest = addAdminOverTimeRequest;
const updateAdminOverTimeRequest = async (req, res) => {
    try {
        const { id } = req.params;
        const parsed = await adminUpdateSchema.parseAsync(req.body);
        const targetUserId = parsed.userId;
        const result = await (0, overTimeRequestService_1.updateOverTimeRequestByAdmin)({
            id,
            userId: targetUserId,
            date: parsed.date,
            status: parsed.status,
        });
        if (result.error === "not_found") {
            return res.status(404).json({ success: false, message: "Overtime request not found" });
        }
        if (result.error === "no_fields") {
            return res.status(400).json({ success: false, message: "No fields provided to update" });
        }
        (0, response_1.SuccessResponse)(res, { message: "Overtime request updated successfully" }, 200);
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            return res.status(400).json({ success: false, message: error.errors[0]?.message || "Validation Error" });
        }
        console.error("Error updating admin overtime request:", error);
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};
exports.updateAdminOverTimeRequest = updateAdminOverTimeRequest;
const updateAdminOverTimeRequestStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = await zod_1.z.object({ status: statusEnum }).parseAsync(req.body);
        const result = await (0, overTimeRequestService_1.updateOverTimeStatusByAdmin)({ id, status });
        if (result.error === "not_found") {
            return res.status(404).json({ success: false, message: "Overtime request not found" });
        }
        (0, response_1.SuccessResponse)(res, { message: "Status updated successfully" }, 200);
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            return res.status(400).json({ success: false, message: "Invalid status" });
        }
        console.error("Error updating overtime request status:", error);
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};
exports.updateAdminOverTimeRequestStatus = updateAdminOverTimeRequestStatus;
const deleteAdminOverTimeRequest = async (req, res) => {
    try {
        const { id } = req.params;
        const requesterId = req.user?.id || "";
        const result = await (0, overTimeRequestService_1.deletePendingOverTimeRequest)({ id, requesterId, isAdmin: true });
        if (result.error === "not_found") {
            return res.status(404).json({ success: false, message: "Overtime request not found" });
        }
        if (result.error === "not_pending") {
            return res.status(400).json({ success: false, message: "Only pending requests can be deleted" });
        }
        (0, response_1.SuccessResponse)(res, { message: "Overtime request deleted successfully" }, 200);
    }
    catch (error) {
        console.error("Error deleting admin overtime request:", error);
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};
exports.deleteAdminOverTimeRequest = deleteAdminOverTimeRequest;
