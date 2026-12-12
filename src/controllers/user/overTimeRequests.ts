// src/controllers/user/overTimeRequests.ts

import { Request, Response } from "express";
import { z } from "zod";
import { SuccessResponse } from "../../utils/response";
import {
  createOverTimeRequest,
  deletePendingOverTimeRequest,
  listOverTimeRequests,
  OverTimeFilterStatus,
  updateOverTimeRequestByUser,
} from "../../services/overTimeRequestService";

const dateBodySchema = z.object({
  date: z.string({ required_error: "Date is required" }).min(1, "Date is required"),
});

export const getMyOverTimeRequests = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.max(1, parseInt(req.query.limit as string) || 10);
    const status = ((req.query.status as string) || "pending") as OverTimeFilterStatus;

    const result = await listOverTimeRequests({ userId, status, page, limit });
    SuccessResponse(res, result, 200);
  } catch (error) {
    console.error("Error fetching my overtime requests:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const submitOverTimeRequest = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

    const { date } = await dateBodySchema.parseAsync(req.body);
    await createOverTimeRequest({ userId, date, status: "pending", notifyAdminFlag: true });

    SuccessResponse(res, { message: "Overtime request submitted successfully" }, 201);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ success: false, message: error.errors[0]?.message || "Validation Error" });
    }
    console.error("Error submitting overtime request:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const editMyOverTimeRequest = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

    const { id } = req.params;
    const { date } = await dateBodySchema.parseAsync(req.body);

    const result = await updateOverTimeRequestByUser({ id, requesterId: userId, date });
    if (result.error === "not_found") {
      return res.status(404).json({ success: false, message: "Overtime request not found" });
    }
    if (result.error === "forbidden") {
      return res.status(403).json({ success: false, message: "You can only edit your own requests" });
    }
    if (result.error === "not_pending") {
      return res.status(400).json({ success: false, message: "Only pending requests can be edited" });
    }

    SuccessResponse(res, { message: "Overtime request updated successfully" }, 200);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ success: false, message: error.errors[0]?.message || "Validation Error" });
    }
    console.error("Error updating my overtime request:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const deleteMyOverTimeRequest = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

    const { id } = req.params;
    const result = await deletePendingOverTimeRequest({ id, requesterId: userId, isAdmin: false });

    if (result.error === "not_found") {
      return res.status(404).json({ success: false, message: "Overtime request not found" });
    }
    if (result.error === "forbidden") {
      return res.status(403).json({ success: false, message: "You can only delete your own requests" });
    }
    if (result.error === "not_pending") {
      return res.status(400).json({ success: false, message: "Only pending requests can be deleted" });
    }

    SuccessResponse(res, { message: "Overtime request deleted successfully" }, 200);
  } catch (error) {
    console.error("Error deleting my overtime request:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};
