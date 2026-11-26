export interface DelayCalculationInput {
  rawLostMinutes: number;
  permissionHours: number;
  delayPermissionMinutes: number;
}

export interface OnsiteLostMinutesInput {
  fromDate: Date;
  toDate?: Date | null;
  shiftFromH: number;
  shiftFromM: number;
  shiftToH: number;
  shiftToM: number;
}

/**
 * Calculates late arrival and early departure minutes against shift boundaries.
 * Coming early does not offset early departure, and staying late does not offset late arrival.
 */
export function calculateOnsiteLostMinutes({
  fromDate,
  toDate,
  shiftFromH,
  shiftFromM,
  shiftToH,
  shiftToM,
}: OnsiteLostMinutesInput): {
  lateMinutes: number;
  earlyMinutes: number;
  totalLostMinutes: number;
} {
  const checkInMinutes = fromDate.getHours() * 60 + fromDate.getMinutes();
  const shiftStartMinutes = shiftFromH * 60 + shiftFromM;
  const lateMinutes = Math.max(0, checkInMinutes - shiftStartMinutes);

  let earlyMinutes = 0;
  if (toDate) {
    const checkOutMinutes = toDate.getHours() * 60 + toDate.getMinutes();
    let shiftEndMinutes = shiftToH * 60 + shiftToM;
    if (shiftEndMinutes < shiftStartMinutes) {
      shiftEndMinutes += 24 * 60;
    }
    let adjustedCheckOut = checkOutMinutes;
    if (shiftEndMinutes >= 24 * 60 && adjustedCheckOut < shiftStartMinutes) {
      adjustedCheckOut += 24 * 60;
    }
    earlyMinutes = Math.max(0, shiftEndMinutes - adjustedCheckOut);
  }

  return {
    lateMinutes,
    earlyMinutes,
    totalLostMinutes: lateMinutes + earlyMinutes,
  };
}

/**
 * Calculates delay hours by deducting approved permission hours before applying
 * the delay grace period (settings.delay_premission_minutes).
 */
export function calculateDelayHours({
  rawLostMinutes,
  permissionHours,
  delayPermissionMinutes,
}: DelayCalculationInput): number {
  const safeLostMinutes = Math.max(0, rawLostMinutes);
  const permissionMinutes = Math.max(0, permissionHours) * 60;
  // Deduct approved permissions before checking the grace threshold so covered
  // permission hours do not consume the employee's arrival grace period.
  const netLostMinutes = Math.max(
    0,
    Number((safeLostMinutes - permissionMinutes).toFixed(4))
  );

  if (netLostMinutes <= delayPermissionMinutes) {
    return 0;
  }

  return Number((netLostMinutes / 60).toFixed(2));
}
