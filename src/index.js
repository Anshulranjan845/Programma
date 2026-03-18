import "dotenv/config";
import express, { json } from "express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { config } from "./config/index.js";
import { logger } from "./config/logger.js";

import authRoutes from "./routes/auth.route.js";

import { corsMiddleware } from "./middlewares/cors.middleware.js";
import errorHandler from "./middlewares/error.middleware.js";
import { reqLogger } from "./middlewares/req.middleware.js";
import submissionRoutes from "./routes/submissions.route.js";
import playlistRoutes from "./routes/playlist.route.js";
import userRouter from "./routes/user.route.js";
import AiRouter from "./routes/ai.route.js";
import problemRoutes from "./routes/problem.route.js";

const app = express();

app.use(corsMiddleware);
app.use(
  helmet({
    crossOriginOpenerPolicy: false,
    crossOriginEmbedderPolicy: false,
  }),
);
app.use(reqLogger);
app.use(json());
app.use(cookieParser());
app.use("/auth", authRoutes);
app.use("/problems", problemRoutes);
app.use("/execute", submissionRoutes);
app.use("/playlists", playlistRoutes);
app.use("/user", userRouter);
app.use("/ai", AiRouter);

app.get("/", (req, res) => {
  res.send("Hello from index.js of user-service");
});

app.get("/health", (req, res) => {
  res.status(200).json({
    message: "ok",
  });
});

app.use(errorHandler);

const startServer = async () => {
  try {
    const server = app.listen(config.PORT, () => {
      logger.info(
        `${config.SERVICE_NAME} is running on http://localhost:${config.PORT}`,
      );
    });
  } catch (error) {
    logger.error("Failed to Start Server", error);
    process.exit(1);
  }
};
startServer();
