// src/controllers/admin/overTimeRequests.ts

import { Request, Response } from "express";
import { z } from "zod";
import { SuccessResponse } from "../../utils/response";
import {
  createOverTimeRequest,
  deletePendingOverTimeRequest,
  listOverTimeRequests,
  OverTimeFilterStatus,
  OverTimeStatus,
  updateOverTimeRequestByAdmin,
  updateOverTimeStatusByAdmin,
} from "../../services/overTimeRequestService";

const statusEnum = z.enum(["pending", "approve", "reject"]);

const adminCreateSchema = z.object({
  userId: z.string().min(1).optional(),
  date: z.string({ required_error: "Date is required" }).min(1, "Date is required"),
  status: statusEnum.optional().default("pending"),
});

const adminUpdateSchema = z.object({
  userId: z.string().min(1).optional(),
  date: z.string().min(1).optional(),
  status: statusEnum.optional(),
});

export const getAdminOverTimeRequests = async (req: Request, res: Response) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.max(1, parseInt(req.query.limit as string) || 10);
    const status = ((req.query.status as string) || "pending") as OverTimeFilterStatus;
    const userId = (req.query.userId as string) || undefined;

    const result = await listOverTimeRequests({ userId, status, page, limit });
    SuccessResponse(res, result, 200);
  } catch (error) {
    console.error("Error fetching admin overtime requests:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const addAdminOverTimeRequest = async (req: Request, res: Response) => {
  try {
    const parsed = await adminCreateSchema.parseAsync(req.body);
    const targetUserId = parsed.userId || (req as any).user?.id;
    if (!targetUserId) {
      return res.status(400).json({ success: false, message: "User ID is required" });
    }

    await createOverTimeRequest({
      userId: targetUserId,
      date: parsed.date,
      status: parsed.status as OverTimeStatus,
      notifyAdminFlag: false,
    });

    SuccessResponse(res, { message: "Overtime request created successfully" }, 201);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ success: false, message: error.errors[0]?.message || "Validation Error" });
    }
    console.error("Error creating admin overtime request:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const updateAdminOverTimeRequest = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const parsed = await adminUpdateSchema.parseAsync(req.body);
    const targetUserId = parsed.userId;

    const result = await updateOverTimeRequestByAdmin({
      id,
      userId: targetUserId,
      date: parsed.date,
      status: parsed.status as OverTimeStatus | undefined,
    });

    if (result.error === "not_found") {
      return res.status(404).json({ success: false, message: "Overtime request not found" });
    }
    if (result.error === "no_fields") {
      return res.status(400).json({ success: false, message: "No fields provided to update" });
    }

    SuccessResponse(res, { message: "Overtime request updated successfully" }, 200);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ success: false, message: error.errors[0]?.message || "Validation Error" });
    }
    console.error("Error updating admin overtime request:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const updateAdminOverTimeRequestStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = await z.object({ status: statusEnum }).parseAsync(req.body);

    const result = await updateOverTimeStatusByAdmin({ id, status });
    if (result.error === "not_found") {
      return res.status(404).json({ success: false, message: "Overtime request not found" });
    }

    SuccessResponse(res, { message: "Status updated successfully" }, 200);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }
    console.error("Error updating overtime request status:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const deleteAdminOverTimeRequest = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const requesterId = (req as any).user?.id || "";
    const result = await deletePendingOverTimeRequest({ id, requesterId, isAdmin: true });

    if (result.error === "not_found") {
      return res.status(404).json({ success: false, message: "Overtime request not found" });
    }
    if (result.error === "not_pending") {
      return res.status(400).json({ success: false, message: "Only pending requests can be deleted" });
    }

    SuccessResponse(res, { message: "Overtime request deleted successfully" }, 200);
  } catch (error) {
    console.error("Error deleting admin overtime request:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};
