"use strict";
// src/controllers/user/overTimeRequests.ts
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteMyOverTimeRequest = exports.editMyOverTimeRequest = exports.submitOverTimeRequest = exports.getMyOverTimeRequests = void 0;
const zod_1 = require("zod");
const response_1 = require("../../utils/response");
const overTimeRequestService_1 = require("../../services/overTimeRequestService");
const dateBodySchema = zod_1.z.object({
    date: zod_1.z.string({ required_error: "Date is required" }).min(1, "Date is required"),
});
const getMyOverTimeRequests = async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId)
            return res.status(401).json({ success: false, message: "Unauthorized" });
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.max(1, parseInt(req.query.limit) || 10);
        const status = (req.query.status || "pending");
        const result = await (0, overTimeRequestService_1.listOverTimeRequests)({ userId, status, page, limit });
        (0, response_1.SuccessResponse)(res, result, 200);
    }
    catch (error) {
        console.error("Error fetching my overtime requests:", error);
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};
exports.getMyOverTimeRequests = getMyOverTimeRequests;
const submitOverTimeRequest = async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId)
            return res.status(401).json({ success: false, message: "Unauthorized" });
        const { date } = await dateBodySchema.parseAsync(req.body);
        await (0, overTimeRequestService_1.createOverTimeRequest)({ userId, date, status: "pending", notifyAdminFlag: true });
        (0, response_1.SuccessResponse)(res, { message: "Overtime request submitted successfully" }, 201);
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            return res.status(400).json({ success: false, message: error.errors[0]?.message || "Validation Error" });
        }
        console.error("Error submitting overtime request:", error);
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};
exports.submitOverTimeRequest = submitOverTimeRequest;
const editMyOverTimeRequest = async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId)
            return res.status(401).json({ success: false, message: "Unauthorized" });
        const { id } = req.params;
        const { date } = await dateBodySchema.parseAsync(req.body);
        const result = await (0, overTimeRequestService_1.updateOverTimeRequestByUser)({ id, requesterId: userId, date });
        if (result.error === "not_found") {
            return res.status(404).json({ success: false, message: "Overtime request not found" });
        }
        if (result.error === "forbidden") {
            return res.status(403).json({ success: false, message: "You can only edit your own requests" });
        }
        if (result.error === "not_pending") {
            return res.status(400).json({ success: false, message: "Only pending requests can be edited" });
        }
        (0, response_1.SuccessResponse)(res, { message: "Overtime request updated successfully" }, 200);
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            return res.status(400).json({ success: false, message: error.errors[0]?.message || "Validation Error" });
        }
        console.error("Error updating my overtime request:", error);
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};
exports.editMyOverTimeRequest = editMyOverTimeRequest;
const deleteMyOverTimeRequest = async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId)
            return res.status(401).json({ success: false, message: "Unauthorized" });
        const { id } = req.params;
        const result = await (0, overTimeRequestService_1.deletePendingOverTimeRequest)({ id, requesterId: userId, isAdmin: false });
        if (result.error === "not_found") {
            return res.status(404).json({ success: false, message: "Overtime request not found" });
        }
        if (result.error === "forbidden") {
            return res.status(403).json({ success: false, message: "You can only delete your own requests" });
        }
        if (result.error === "not_pending") {
            return res.status(400).json({ success: false, message: "Only pending requests can be deleted" });
        }
        (0, response_1.SuccessResponse)(res, { message: "Overtime request deleted successfully" }, 200);
    }
    catch (error) {
        console.error("Error deleting my overtime request:", error);
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};
exports.deleteMyOverTimeRequest = deleteMyOverTimeRequest;
