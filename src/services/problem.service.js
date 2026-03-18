import { prisma } from "../config/prisma.js";
import { getCache, invalidateCache, setCache } from "../config/cache.js";

const TTL = {
  ALL_PROBLEMS: 60 * 5, // 5 min
  SINGLE: 60 * 10, // 10 min
  SOLVED: 60 * 2, // 2 min
};

export const Keys = {
  all: () => "problems:all",
  single: (id) => `problems:${id}`,
  solved: (userId) => `problems:solved:${userId}`,
  allForUser: (userId) => `problems:all:${userId}`, // includes solvedBy per user
};

export const createProblemService = async (data, userId) => {
  const problem = await prisma.problem.create({
    data: { ...data, userId },
  });

  // New problem invalidates all-problems cache
  await invalidateCache(Keys.all());

  return problem;
};

export const getAllProblemsService = async (userId) => {
  const cacheKey = Keys.allForUser(userId);

  const cached = await getCache(cacheKey);
  if (cached) return cached;

  const problems = await prisma.problem.findMany({
    include: {
      solvedBy: { where: { userId } },
    },
  });

  await setCache(cacheKey, problems, TTL.ALL_PROBLEMS);
  return problems;
};

export const getProblemByIdService = async (id) => {
  const cacheKey = Keys.single(id);

  const cached = await getCache(cacheKey);
  if (cached) return cached;

  const problem = await prisma.problem.findUnique({ where: { id } });
  if (!problem) return null;

  await setCache(cacheKey, problem, TTL.SINGLE);
  return problem;
};

export const updateProblemService = async (id, data) => {
  const problem = await prisma.problem.update({
    where: { id },
    data,
  });

  // Invalidate both single and list cache
  await invalidateCache(Keys.single(id), Keys.all());

  return problem;
};

export const deleteProblemService = async (id) => {
  await prisma.problem.delete({ where: { id } });
  await invalidateCache(Keys.single(id), Keys.all());
};

export const getSolvedProblemsService = async (userId) => {
  const cacheKey = Keys.solved(userId);

  const cached = await getCache(cacheKey);
  if (cached) return cached;

  const problems = await prisma.problem.findMany({
    where: {
      solvedBy: { some: { userId } },
    },
    include: {
      solvedBy: { where: { userId } },
    },
  });

  await setCache(cacheKey, problems, TTL.SOLVED);
  return problems;
};
