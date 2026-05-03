import { Router, type IRouter } from "express";
import healthRouter from "./health";
import studentRouter from "./student";
import aiRouter from "./ai";

const router: IRouter = Router();

router.use(healthRouter);
router.use(studentRouter);
router.use(aiRouter);

export default router;
