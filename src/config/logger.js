import winston from "winston";
import { config } from "./index.js";

export const logger = winston.createLogger({
  level: config.LOG_LEVEL || "info",
  defaultMeta: { service: config.SERVICE_NAME || "backend-service" },
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.printf(({ level, message, timestamp, service }) => {
      // Pro-tip: .toUpperCase() makes logs easier to scan in the terminal
      return `[${timestamp}] [${level.toUpperCase()}] [${service}]: ${message}`;
    }),
  ),
  transports: [new winston.transports.Console()],
});
