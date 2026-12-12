"use strict";
// src/services/attendanceSheetService.ts
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAttendanceSheetData = void 0;
const db_1 = require("../models/db");
const schema_1 = require("../models/schema");
const drizzle_orm_1 = require("drizzle-orm");
const attendanceService_1 = require("./attendanceService");
const attendanceDelay_1 = require("../utils/attendanceDelay");
const pad = (n) => n.toString().padStart(2, "0");
const getMonthDateRange = (year, month) => {
    const lastDay = new Date(year, month, 0).getDate();
    return {
        fromDateStr: `${year}-${pad(month)}-01`,
        toDateStr: `${year}-${pad(month)}-${pad(lastDay)}`,
    };
};
const getAttendanceSheetData = async ({ year, months, search = "", }) => {
    const allUsers = await db_1.db
        .select({
        id: schema_1.users.id,
        name: schema_1.users.name,
        phone: schema_1.users.phone,
        image: schema_1.users.image,
        role: schema_1.users.role,
        status: schema_1.users.status,
        departmentName: schema_1.departments.name,
    })
        .from(schema_1.users)
        .leftJoin(schema_1.departments, (0, drizzle_orm_1.eq)(schema_1.users.department_id, schema_1.departments.id))
        .where((0, drizzle_orm_1.eq)(schema_1.users.status, "active"))
        .orderBy((0, drizzle_orm_1.sql) `CASE WHEN ${schema_1.departments.name} IS NULL THEN 1 ELSE 0 END`, (0, drizzle_orm_1.asc)(schema_1.departments.name), (0, drizzle_orm_1.asc)(schema_1.users.name));
    const trimmedSearch = search.trim().toLowerCase();
    const filteredUsers = trimmedSearch
        ? allUsers.filter((u) => u.name?.toLowerCase().includes(trimmedSearch) ||
            u.phone?.toLowerCase().includes(trimmedSearch) ||
            u.departmentName?.toLowerCase().includes(trimmedSearch) ||
            u.role?.toLowerCase().includes(trimmedSearch))
        : allUsers;
    const uniqueMonths = Array.from(new Set(months.filter((m) => m >= 1 && m <= 12))).sort((a, b) => a - b);
    const monthRanges = uniqueMonths.map((m) => getMonthDateRange(year, m));
    const rows = await Promise.all(filteredUsers.map(async (u) => {
        const reports = await Promise.all(monthRanges.map(({ fromDateStr, toDateStr }) => (0, attendanceService_1.calculateAttendanceReport)(u.id, fromDateStr, toDateStr, 1, 100)));
        let attendanceDays = 0;
        let onsiteDays = 0;
        let onlineDays = 0;
        let onlineCheckinOnlyDays = 0;
        let onlineCheckoutOnlyDays = 0;
        let onlineAllDays = 0;
        let onlineHours = 0;
        let holidayWithApproveDays = 0;
        let holidayWithoutRequestDays = 0;
        let holidayWithRejectDays = 0;
        let delayHours = 0;
        let overtimeHours = 0;
        for (const rep of reports) {
            onsiteDays += rep.summary.onsiteDays || 0;
            holidayWithApproveDays += rep.summary.holidayApproved || 0;
            holidayWithoutRequestDays += rep.summary.unexcusedAbsence || 0;
            holidayWithRejectDays += rep.summary.holidayRejected || 0;
            delayHours += rep.summary.totalDelayHours || 0;
            overtimeHours += rep.summary.totalOvertimeHours || 0;
            for (const day of rep.report) {
                if (!day.attendance)
                    continue;
                attendanceDays += 1;
                if (day.onlineType) {
                    onlineDays += 1;
                    onlineHours += Number(day.attendance.hours || 0);
                    if (day.onlineType === "checkin")
                        onlineCheckinOnlyDays += 1;
                    else if (day.onlineType === "checkout")
                        onlineCheckoutOnlyDays += 1;
                    else if (day.onlineType === "all")
                        onlineAllDays += 1;
                }
            }
        }
        return {
            user: {
                id: u.id,
                name: u.name,
                phone: u.phone,
                image: u.image,
                role: u.role,
                department: u.departmentName || null,
            },
            attendanceDays,
            onsiteDays,
            onlineDays,
            onlineCheckinOnlyDays,
            onlineCheckoutOnlyDays,
            onlineAllDays,
            onlineHours: Number(onlineHours.toFixed(2)),
            onlineHoursFormatted: (0, attendanceDelay_1.formatHoursToHHMM)(onlineHours),
            holidayDays: holidayWithApproveDays + holidayWithoutRequestDays + holidayWithRejectDays,
            holidayWithApproveDays,
            holidayWithoutRequestDays,
            holidayWithRejectDays,
            delayHours: Number(delayHours.toFixed(2)),
            delayFormatted: (0, attendanceDelay_1.formatHoursToHHMM)(delayHours),
            overtimeHours: Number(overtimeHours.toFixed(2)),
            overtimeFormatted: (0, attendanceDelay_1.formatHoursToHHMM)(overtimeHours),
        };
    }));
    return {
        year,
        months: uniqueMonths,
        totalUsers: rows.length,
        data: rows,
    };
};
exports.getAttendanceSheetData = getAttendanceSheetData;
