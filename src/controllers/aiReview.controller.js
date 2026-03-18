import { generateSubmissionReview } from "../services/ai.service.js";
import { generateSkillReportService } from "../services/ai.service.js";
import { prisma } from "../config/prisma.js";

export const handleAIReview = async (
  problem,
  sourceCode,
  languageName,
  overallStatus,
  results,
) => {
  const formattedData = {
    problem: {
      title: problem.title,
      difficulty: problem.difficulty,
    },
    submission: {
      sourceCode,
      language: languageName,
      status: overallStatus,
    },

    results: results.map((r) => ({
      status: r.status.description,
      time: r.time,
      memory: r.memory,
      passed: r.status.id === 3,
    })),
  };

  return await generateSubmissionReview(formattedData);
};

// or your db path

export const getSkillReport = async (userId) => {
  const submissions = await prisma.submission.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 20,
    include: { problem: true },
  });

  if (!submissions.length) return { message: "No data yet." };

  const tagStats = {};
  const difficultyStats = { EASY: 0, MEDIUM: 0, HARD: 0 };
  let accepted = 0;

  submissions.forEach((sub) => {
    if (sub.status === "Accepted") accepted++;
    if (sub.problem?.difficulty) difficultyStats[sub.problem.difficulty]++;

    const tags = sub.problem?.tags || [];
    tags.forEach((tag) => {
      if (!tagStats[tag]) tagStats[tag] = { total: 0, passed: 0 };
      tagStats[tag].total++;
      if (sub.status === "Accepted") tagStats[tag].passed++;
    });
  });

  const statsData = {
    total: submissions.length,
    acceptanceRate: `${Math.round((accepted / submissions.length) * 100)}%`,
    difficultyStats,
    tagStats,
    recentProblems: submissions.slice(0, 5).map((s) => s.problem.title),
  };

  return await generateSkillReportService(statsData);
};
