import express from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import {
  executeCode,
  getAllSubmissions,
  getSubmissions,
} from "../controllers/submission.controller.js";

const submissionRoutes = express.Router();

submissionRoutes.post("/execute-code/:problemId", authMiddleware, executeCode);

submissionRoutes.get("/submissions/:problemId", authMiddleware, getSubmissions);

submissionRoutes.get("/submissions", authMiddleware, getAllSubmissions);

export default submissionRoutes;
