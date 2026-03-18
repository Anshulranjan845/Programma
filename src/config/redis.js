import Redis from "ioredis";
import { config } from "./index.js";
import { logger } from "./logger.js";

class RedisClient {
  static #instance = null;
  static #isConnected = false;

  constructor() {
    throw new Error("Use RedisClient.getInstance() instead of new.");
  }

  static getInstance() {
    if (!RedisClient.#instance) {
      RedisClient.#instance = new Redis(config.REDIS_URL, {
        retryStrategy: (times) => {
          const delay = Math.min(times * 50, 2000);
          return delay;
        },
        maxRetriesPerRequest: 3,
      });

      this.#setupEventListeners();
    }
    return RedisClient.#instance;
  }

  static #setupEventListeners() {
    const client = RedisClient.#instance;

    client.on("connect", () => {
      RedisClient.#isConnected = true;
      logger.info("Connected to Redis");
    });

    client.on("error", (err) => {
      RedisClient.#isConnected = false;
      logger.error(`Redis connection error: ${err.message}`);
    });

    client.on("close", () => {
      RedisClient.#isConnected = false;
      logger.warn("Redis connection closed");
    });

    client.on("reconnecting", () => {
      logger.warn("Reconnecting to Redis...");
    });

    client.on("ready", () => {
      logger.info("Redis client is ready and synchronized");
    });

    client.on("end", () => {
      RedisClient.#isConnected = false;
      logger.warn("Redis connection ended");
    });
  }

  static async closeConnection() {
    if (RedisClient.#instance) {
      try {
        await RedisClient.#instance.quit();
        logger.info("Redis connection closed gracefully");
      } catch (err) {
        logger.error("Error closing Redis connection:", err);
      }
    }
  }

  static isReady() {
    return RedisClient.#isConnected;
  }

  static async testConnection() {
    if (!RedisClient.#instance) return false;
    try {
      await RedisClient.#instance.ping();
      return true;
    } catch (err) {
      logger.error("Redis connection test failed:", err);
      return false;
    }
  }
}

export const redis = RedisClient.getInstance();
export { RedisClient };
