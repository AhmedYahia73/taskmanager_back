// src/controllers/admin/attendanceSheet.ts

import { Request, Response } from "express";
import { SuccessResponse } from "../../utils/response";
import { getAttendanceSheetData } from "../../services/attendanceSheetService";

export const getAttendanceSheet = async (req: Request, res: Response) => {
  try {
    const now = new Date();
    const year = parseInt(req.query.year as string, 10) || now.getFullYear();

    const monthsParam = req.query.months as string | string[] | undefined;
    let months: number[] = [];

    if (Array.isArray(monthsParam)) {
      months = monthsParam.map((m) => parseInt(m, 10)).filter((m) => !isNaN(m));
    } else if (typeof monthsParam === "string" && monthsParam.trim().length > 0) {
      months = monthsParam
        .split(",")
        .map((m) => parseInt(m.trim(), 10))
        .filter((m) => !isNaN(m));
    }

    if (months.length === 0) {
      months = [now.getMonth() + 1];
    }

    const search = (req.query.search as string) || "";
    const result = await getAttendanceSheetData({ year, months, search });

    SuccessResponse(res, result, 200);
  } catch (error) {
    console.error("Error generating attendance sheet:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};
