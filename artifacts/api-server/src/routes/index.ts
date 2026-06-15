import { Router, type IRouter } from "express";
import healthRouter from "./health";
import emergencyRouter from "./emergency.js";
import alertsRouter from "./alerts.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(emergencyRouter);
router.use(alertsRouter);

export default router;
