import { redis } from "./redis.js";
import { logger } from "./logger.js";

// TTL constants (seconds)
export const TTL = {
  PROBLEMS_LIST: 60 * 5, // 5 min  — list of all problems
  PROBLEM_DETAIL: 60 * 10, // 10 min — single problem detail
  SOLVED_PROBLEMS: 60 * 2, // 2 min  — user's solved list (changes often)
};

export const CacheKeys = {
  allProblems: () => "problems:all",
  problem: (id) => `problems:${id}`,
  solvedByUser: (userId) => `problems:solved:${userId}`,
};

export const getCache = async (key) => {
  try {
    const data = await redis.get(key);
    return data ? JSON.parse(data) : null;
  } catch (err) {
    logger.warn("Redis getCache error", { key, err: err.message });
    return null;
  }
};

export const setCache = async (key, value, ttl) => {
  try {
    await redis.setEx(key, ttl, JSON.stringify(value));
  } catch (err) {
    logger.warn("Redis setCache error", { key, err: err.message });
  }
};

export const invalidateCache = async (...keys) => {
  try {
    if (keys.length) await redis.del(keys);
  } catch (err) {
    logger.warn("Redis invalidateCache error", { keys, err: err.message });
  }
};
