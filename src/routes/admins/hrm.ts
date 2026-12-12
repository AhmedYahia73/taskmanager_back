import { Router } from "express";
import { 
    getHolidayRequests, updateHolidayRequestStatus, addHolidayRequest, updateHolidayRequest, deleteHolidayRequest,
    getOnlineRequests, updateOnlineRequestStatus, addOnlineRequest, updateOnlineRequest, deleteOnlineRequest,
    getPermissions, updatePermissionStatus, addPermission, updatePermission, deletePermission,
    getAttendance, addAttendance, updateAttendance, deleteAttendance, getUserAttendanceCurrentStatus,
    getHolidaysSystem, updateHolidaysSystem,
    getExtraTimeRequests, updateExtraTimeRequestStatus, deleteExtraTimeRequest, addExtraTimeRequest
} from "../../controllers/admin/hrm";
import {
    getAdminOverTimeRequests,
    addAdminOverTimeRequest,
    updateAdminOverTimeRequest,
    updateAdminOverTimeRequestStatus,
    deleteAdminOverTimeRequest,
} from "../../controllers/admin/overTimeRequests";
import { checkAdmin } from "../../middlewares/checkpermission";
import { getAttendanceSheet } from "../../controllers/admin/attendanceSheet";

const hrmRouter = Router();

// Holiday Requests
hrmRouter.get("/holiday-requests", getHolidayRequests);
hrmRouter.post("/holiday-requests", addHolidayRequest);
hrmRouter.put("/holiday-requests/:id", updateHolidayRequest);
hrmRouter.delete("/holiday-requests/:id", deleteHolidayRequest);
hrmRouter.put("/holiday-requests/:id/status", updateHolidayRequestStatus);

// Online Requests
hrmRouter.get("/online-requests", getOnlineRequests);
hrmRouter.post("/online-requests", addOnlineRequest);
hrmRouter.put("/online-requests/:id", updateOnlineRequest);
hrmRouter.delete("/online-requests/:id", deleteOnlineRequest);
hrmRouter.put("/online-requests/:id/status", updateOnlineRequestStatus);

// Permissions
hrmRouter.get("/permissions", getPermissions);
hrmRouter.post("/permissions", addPermission);
hrmRouter.put("/permissions/:id", updatePermission);
hrmRouter.delete("/permissions/:id", deletePermission);
hrmRouter.put("/permissions/:id/status", updatePermissionStatus);

// Extra Time Requests (Early Attend / Late Leave)
hrmRouter.get("/extra-time-requests", getExtraTimeRequests);
hrmRouter.post("/extra-time-requests", addExtraTimeRequest);
hrmRouter.put("/extra-time-requests/:id/status", updateExtraTimeRequestStatus);
hrmRouter.delete("/extra-time-requests/:id", deleteExtraTimeRequest);

// OverTime Requests (Admin only)
hrmRouter.get("/over-time-requests", checkAdmin(), getAdminOverTimeRequests);
hrmRouter.post("/over-time-requests", checkAdmin(), addAdminOverTimeRequest);
hrmRouter.put("/over-time-requests/:id", checkAdmin(), updateAdminOverTimeRequest);
hrmRouter.put("/over-time-requests/:id/status", checkAdmin(), updateAdminOverTimeRequestStatus);
hrmRouter.delete("/over-time-requests/:id", checkAdmin(), deleteAdminOverTimeRequest);

// Attendance
hrmRouter.get("/attendance", getAttendance);
hrmRouter.get("/attendance-sheet", checkAdmin(), getAttendanceSheet);
hrmRouter.get("/attendance/status/:userId", getUserAttendanceCurrentStatus);
hrmRouter.post("/attendance", addAttendance);
hrmRouter.put("/attendance/:id", updateAttendance);
hrmRouter.delete("/attendance/:id", deleteAttendance);

// Holidays System
hrmRouter.get("/holidays-system", getHolidaysSystem);
hrmRouter.put("/holidays-system", updateHolidaysSystem);

export default hrmRouter;
