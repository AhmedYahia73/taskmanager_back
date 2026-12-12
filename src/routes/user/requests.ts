import { Router } from "express";
import {
  submitHolidayRequest,
  submitOnlineRequest,
  submitPermission,
  submitExtraTimeRequest,
  getMyExtraTimeRequests,
} from "../../controllers/user/requests";
import {
  getMyOverTimeRequests,
  submitOverTimeRequest,
  editMyOverTimeRequest,
  deleteMyOverTimeRequest,
} from "../../controllers/user/overTimeRequests";
import { authenticated } from "../../middlewares/authenticated";
import { authorizeRoles } from "../../middlewares/authorized";

const requestRouter = Router();

// Apply auth middleware for user
requestRouter.use(authenticated);

requestRouter.post("/holiday", submitHolidayRequest);
requestRouter.post("/online", submitOnlineRequest);
requestRouter.post("/permission", submitPermission);
requestRouter.post("/extra-time", submitExtraTimeRequest);
requestRouter.get("/extra-time", getMyExtraTimeRequests);

// OverTime Requests (engineer & leader_sales)
const overTimeGuard = authorizeRoles("engineer", "leader_sales");
requestRouter.get("/over-time", overTimeGuard, getMyOverTimeRequests);
requestRouter.post("/over-time", overTimeGuard, submitOverTimeRequest);
requestRouter.put("/over-time/:id", overTimeGuard, editMyOverTimeRequest);
requestRouter.delete("/over-time/:id", overTimeGuard, deleteMyOverTimeRequest);

export default requestRouter;
