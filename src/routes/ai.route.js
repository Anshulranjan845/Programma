import express from "express";
import { getSkillReport } from "../controllers/aiReview.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

const AiRouter = express.Router();

AiRouter.get("/skill-report", authMiddleware, getSkillReport);

export default AiRouter;
