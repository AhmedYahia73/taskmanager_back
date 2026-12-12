"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const requests_1 = require("../../controllers/user/requests");
const overTimeRequests_1 = require("../../controllers/user/overTimeRequests");
const authenticated_1 = require("../../middlewares/authenticated");
const authorized_1 = require("../../middlewares/authorized");
const requestRouter = (0, express_1.Router)();
// Apply auth middleware for user
requestRouter.use(authenticated_1.authenticated);
requestRouter.post("/holiday", requests_1.submitHolidayRequest);
requestRouter.post("/online", requests_1.submitOnlineRequest);
requestRouter.post("/permission", requests_1.submitPermission);
requestRouter.post("/extra-time", requests_1.submitExtraTimeRequest);
requestRouter.get("/extra-time", requests_1.getMyExtraTimeRequests);
// OverTime Requests (engineer & leader_sales)
const overTimeGuard = (0, authorized_1.authorizeRoles)("engineer", "leader_sales");
requestRouter.get("/over-time", overTimeGuard, overTimeRequests_1.getMyOverTimeRequests);
requestRouter.post("/over-time", overTimeGuard, overTimeRequests_1.submitOverTimeRequest);
requestRouter.put("/over-time/:id", overTimeGuard, overTimeRequests_1.editMyOverTimeRequest);
requestRouter.delete("/over-time/:id", overTimeGuard, overTimeRequests_1.deleteMyOverTimeRequest);
exports.default = requestRouter;
