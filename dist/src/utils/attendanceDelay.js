"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateOnsiteLostMinutes = calculateOnsiteLostMinutes;
exports.calculateDelayHours = calculateDelayHours;
exports.calculateOvertimeHours = calculateOvertimeHours;
exports.formatHoursToHHMM = formatHoursToHHMM;
/**
 * Calculates late arrival, early departure, and overtime minutes against shift boundaries.
 * Coming early does not offset early departure, and staying late does not offset late arrival.
 */
function calculateOnsiteLostMinutes({ fromDate, toDate, shiftFromH, shiftFromM, shiftToH, shiftToM, }) {
    const checkInMinutes = fromDate.getHours() * 60 + fromDate.getMinutes();
    const shiftStartMinutes = shiftFromH * 60 + shiftFromM;
    const lateMinutes = Math.max(0, checkInMinutes - shiftStartMinutes);
    let earlyMinutes = 0;
    let overtimeMinutes = 0;
    if (toDate) {
        const checkOutMinutes = toDate.getHours() * 60 + toDate.getMinutes();
        let shiftEndMinutes = shiftToH * 60 + shiftToM;
        if (shiftEndMinutes < shiftStartMinutes) {
            shiftEndMinutes += 24 * 60;
        }
        const fromDay = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
        const toDay = new Date(toDate.getFullYear(), toDate.getMonth(), toDate.getDate());
        const dayDiff = Math.round((toDay.getTime() - fromDay.getTime()) / (24 * 60 * 60 * 1000));
        let adjustedCheckOut = checkOutMinutes;
        if (dayDiff > 0) {
            adjustedCheckOut += dayDiff * 24 * 60;
        }
        else if (shiftEndMinutes >= 24 * 60 && adjustedCheckOut < shiftStartMinutes) {
            adjustedCheckOut += 24 * 60;
        }
        earlyMinutes = Math.max(0, shiftEndMinutes - adjustedCheckOut);
        overtimeMinutes = Math.max(0, adjustedCheckOut - shiftEndMinutes);
    }
    return {
        lateMinutes,
        earlyMinutes,
        totalLostMinutes: lateMinutes + earlyMinutes,
        overtimeMinutes,
    };
}
/**
 * Calculates delay hours by deducting approved permission hours before applying
 * the delay grace period (settings.delay_premission_minutes).
 */
function calculateDelayHours({ rawLostMinutes, permissionHours, delayPermissionMinutes, }) {
    const safeLostMinutes = Math.max(0, rawLostMinutes);
    const permissionMinutes = Math.max(0, permissionHours) * 60;
    // Deduct approved permissions before checking the grace threshold so covered
    // permission hours do not consume the employee's arrival grace period.
    const netLostMinutes = Math.max(0, Number((safeLostMinutes - permissionMinutes).toFixed(4)));
    if (netLostMinutes <= delayPermissionMinutes) {
        return 0;
    }
    return Number((netLostMinutes / 60).toFixed(2));
}
/**
 * Single source of truth for calculating overtime hours.
 * Overtime is ONLY calculated when an OverTimeRequest is approved for the user on that date.
 */
function calculateOvertimeHours({ isOvertimeApproved, isApprovedOnline, hasCheckedOut, workedHours, dailyOfficialHours, onsiteOvertimeMinutes, }) {
    if (!isOvertimeApproved || !hasCheckedOut) {
        return 0;
    }
    if (isApprovedOnline) {
        return workedHours > dailyOfficialHours
            ? Number((workedHours - dailyOfficialHours).toFixed(2))
            : 0;
    }
    return onsiteOvertimeMinutes > 0
        ? Number((onsiteOvertimeMinutes / 60).toFixed(2))
        : 0;
}
/**
 * Formats decimal hours into zero-padded HH:MM (e.g., 9 -> "09:00", 1.5 -> "01:30").
 */
function formatHoursToHHMM(hours) {
    const safeMinutes = Math.max(0, Math.round((hours || 0) * 60));
    const h = Math.floor(safeMinutes / 60);
    const m = safeMinutes % 60;
    return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
}
