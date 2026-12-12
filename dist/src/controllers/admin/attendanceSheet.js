"use strict";
// src/controllers/admin/attendanceSheet.ts
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAttendanceSheet = void 0;
const response_1 = require("../../utils/response");
const attendanceSheetService_1 = require("../../services/attendanceSheetService");
const getAttendanceSheet = async (req, res) => {
    try {
        const now = new Date();
        const year = parseInt(req.query.year, 10) || now.getFullYear();
        const monthsParam = req.query.months;
        let months = [];
        if (Array.isArray(monthsParam)) {
            months = monthsParam.map((m) => parseInt(m, 10)).filter((m) => !isNaN(m));
        }
        else if (typeof monthsParam === "string" && monthsParam.trim().length > 0) {
            months = monthsParam
                .split(",")
                .map((m) => parseInt(m.trim(), 10))
                .filter((m) => !isNaN(m));
        }
        if (months.length === 0) {
            months = [now.getMonth() + 1];
        }
        const search = req.query.search || "";
        const result = await (0, attendanceSheetService_1.getAttendanceSheetData)({ year, months, search });
        (0, response_1.SuccessResponse)(res, result, 200);
    }
    catch (error) {
        console.error("Error generating attendance sheet:", error);
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};
exports.getAttendanceSheet = getAttendanceSheet;
