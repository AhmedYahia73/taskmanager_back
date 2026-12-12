// src/services/attendanceSheetService.ts

import { db } from "../models/db";
import { departments, users } from "../models/schema";
import { asc, eq, sql } from "drizzle-orm";
import { calculateAttendanceReport } from "./attendanceService";
import { formatHoursToHHMM } from "../utils/attendanceDelay";

const pad = (n: number) => n.toString().padStart(2, "0");

const getMonthDateRange = (year: number, month: number) => {
  const lastDay = new Date(year, month, 0).getDate();
  return {
    fromDateStr: `${year}-${pad(month)}-01`,
    toDateStr: `${year}-${pad(month)}-${pad(lastDay)}`,
  };
};

export interface AttendanceSheetRow {
  user: {
    id: string;
    name: string;
    phone: string;
    image: string | null;
    role: string;
    department: string | null;
  };
  attendanceDays: number;
  onsiteDays: number;
  onlineDays: number;
  onlineCheckinOnlyDays: number;
  onlineCheckoutOnlyDays: number;
  onlineAllDays: number;
  onlineHours: number;
  onlineHoursFormatted: string;
  holidayDays: number;
  holidayWithApproveDays: number;
  holidayWithoutRequestDays: number;
  holidayWithRejectDays: number;
  delayHours: number;
  delayFormatted: string;
  overtimeHours: number;
  overtimeFormatted: string;
}

export const getAttendanceSheetData = async ({
  year,
  months,
  search = "",
}: {
  year: number;
  months: number[];
  search?: string;
}) => {
  const allUsers = await db
    .select({
      id: users.id,
      name: users.name,
      phone: users.phone,
      image: users.image,
      role: users.role,
      status: users.status,
      departmentName: departments.name,
    })
    .from(users)
    .leftJoin(departments, eq(users.department_id, departments.id))
    .where(eq(users.status, "active"))
    .orderBy(
      sql`CASE WHEN ${departments.name} IS NULL THEN 1 ELSE 0 END`,
      asc(departments.name),
      asc(users.name)
    );

  const trimmedSearch = search.trim().toLowerCase();
  const filteredUsers = trimmedSearch
    ? allUsers.filter(
        (u) =>
          u.name?.toLowerCase().includes(trimmedSearch) ||
          u.phone?.toLowerCase().includes(trimmedSearch) ||
          u.departmentName?.toLowerCase().includes(trimmedSearch) ||
          u.role?.toLowerCase().includes(trimmedSearch)
      )
    : allUsers;

  const uniqueMonths = Array.from(new Set(months.filter((m) => m >= 1 && m <= 12))).sort((a, b) => a - b);
  const monthRanges = uniqueMonths.map((m) => getMonthDateRange(year, m));

  const rows: AttendanceSheetRow[] = await Promise.all(
    filteredUsers.map(async (u) => {
      const reports = await Promise.all(
        monthRanges.map(({ fromDateStr, toDateStr }) =>
          calculateAttendanceReport(u.id, fromDateStr, toDateStr, 1, 100)
        )
      );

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
          if (!day.attendance) continue;
          attendanceDays += 1;

          if (day.onlineType) {
            onlineDays += 1;
            onlineHours += Number(day.attendance.hours || 0);

            if (day.onlineType === "checkin") onlineCheckinOnlyDays += 1;
            else if (day.onlineType === "checkout") onlineCheckoutOnlyDays += 1;
            else if (day.onlineType === "all") onlineAllDays += 1;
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
        onlineHoursFormatted: formatHoursToHHMM(onlineHours),
        holidayDays: holidayWithApproveDays + holidayWithoutRequestDays + holidayWithRejectDays,
        holidayWithApproveDays,
        holidayWithoutRequestDays,
        holidayWithRejectDays,
        delayHours: Number(delayHours.toFixed(2)),
        delayFormatted: formatHoursToHHMM(delayHours),
        overtimeHours: Number(overtimeHours.toFixed(2)),
        overtimeFormatted: formatHoursToHHMM(overtimeHours),
      };
    })
  );

  return {
    year,
    months: uniqueMonths,
    totalUsers: rows.length,
    data: rows,
  };
};
