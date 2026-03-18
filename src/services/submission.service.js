import { prisma } from "../config/prisma.js";
import { getCache, setCache, invalidateCache } from "../config/cache.js";

const TTL = {
  SUBMISSIONS: 60 * 2, // 2 min
};

const Keys = {
  userSubmissions: (userId) => `submissions:user:${userId}`,
  problemSubmissions: (userId, problemId) =>
    `submissions:user:${userId}:problem:${problemId}`,
};

export const saveSubmissionService = async ({
  userId,
  problemId,
  language,
  sourceCode,
  stdin,
  results, // array of Judge0 results
  testcases, // original testcases from problem
}) => {
  // Derive overall status — ACCEPTED only if all test cases passed
  const allPassed = results.every((r) => r.status.id === 3);
  const overallStatus = allPassed
    ? "Accepted"
    : results.find((r) => r.status.id !== 3)?.status?.description ||
      "Wrong Answer";

  const submission = await prisma.submission.create({
    data: {
      userId,
      problemId,
      language,
      sourceCode,
      stdin: stdin ?? null,
      stdout: results[0]?.stdout ?? null,
      stderr: results[0]?.stderr ?? null,
      compileOutput: results[0]?.compile_output ?? null,
      status: overallStatus,
      memory: results[0]?.memory ?? null,
      time: results[0]?.time ?? null,

      testCases: {
        create: results.map((r, i) => ({
          testCase: i + 1,
          passed: r.status.id === 3,
          stdout: r.stdout ?? null,
          expected: testcases[i].output,
          stderr: r.stderr ?? null,
          compileOutput: r.compile_output ?? null,
          status: r.status.description,
          memory: r.memory ?? null,
          time: r.time ?? null,
        })),
      },
    },
    include: { testCases: true },
  });

  // If all passed → mark problem as solved (idempotent)
  if (allPassed) {
    await prisma.problemSolved.upsert({
      where: { userId_problemId: { userId, problemId } },
      update: {}, // already exists, no-op
      create: { userId, problemId },
    });

    // Invalidate solved cache for this user
    await invalidateCache(`problems:solved:${userId}`);
  }

  // Invalidate submission caches
  await invalidateCache(
    Keys.userSubmissions(userId),
    Keys.problemSubmissions(userId, problemId),
  );

  return { submission, allPassed, overallStatus };
};

export const getSubmissionsService = async (userId, problemId) => {
  const cacheKey = Keys.problemSubmissions(userId, problemId);

  const cached = await getCache(cacheKey);
  if (cached) return cached;

  const submissions = await db.submission.findMany({
    where: { userId, problemId },
    orderBy: { createdAt: "desc" },
    include: { testCases: true },
  });

  await setCache(cacheKey, submissions, TTL.SUBMISSIONS);
  return submissions;
};

export const getAllSubmissionsService = async (userId) => {
  const cacheKey = Keys.userSubmissions(userId);

  const cached = await getCache(cacheKey);
  if (cached) return cached;

  const submissions = await db.submission.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: { testCases: true },
  });

  await setCache(cacheKey, submissions, TTL.SUBMISSIONS);
  return submissions;
};
