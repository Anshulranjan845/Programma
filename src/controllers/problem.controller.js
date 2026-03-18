import {
  getJudge0LanguageId,
  pollBatchResults,
  submitBatch,
} from "../utils/judge0.js";
import {
  createProblemService,
  deleteProblemService,
  getAllProblemsService,
  getProblemByIdService,
  getSolvedProblemsService,
  updateProblemService,
  Keys,
} from "../services/problem.service.js";
import { asyncHandler } from "../utils/asynchandler.js";
import { BadRequestError } from "../utils/error.js";
export const createProblem = async (req, res) => {
  const {
    title,
    description,
    difficulty,
    tags,
    examples,
    constraints,
    testcases,
    codeSnippets,
    referenceSolutions,
  } = req.body;

  // going to check the user role once again

  try {
    for (const [language, solutionCode] of Object.entries(referenceSolutions)) {
      const languageId = getJudge0LanguageId(language);

      if (!languageId) {
        return res
          .status(400)
          .json({ error: `Language ${language} is not supported` });
      }

      //
      const submissions = testcases.map(({ input, output }) => ({
        source_code: solutionCode,
        language_id: languageId,
        stdin: input,
        expected_output: output,
      }));

      const submissionResults = await submitBatch(submissions);

      const tokens = submissionResults.map((res) => res.token);

      const results = await pollBatchResults(tokens);

      for (let i = 0; i < results.length; i++) {
        const result = results[i];
        console.log("Result-----", result);
        // console.log(
        //   `Testcase ${i + 1} and Language ${language} ----- result ${JSON.stringify(result.status.description)}`
        // );
        if (result.status.id !== 3) {
          return res.status(400).json({
            error: `Testcase ${i + 1} failed for language ${language}`,
          });
        }
      }
    }

    const newProblem = await prisma.problem.create({
      data: {
        title,
        description,
        difficulty,
        tags,
        examples,
        constraints,
        testcases,
        codeSnippets,
        referenceSolutions,
        userId: req.user.id,
      },
    });

    return res.status(201).json({
      sucess: true,
      message: "Message Created Successfully",
      problem: newProblem,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      error: "Error While Creating Problem",
    });
  }
};

export const getAllProblems = async (req, res) => {
  try {
    const problems = await getAllProblemsService(req.user.id);

    return res.status(200).json({
      success: true,
      message: "Problems fetched successfully.",
      count: problems.length,
      problems,
    });
  } catch (error) {
    console.error("getAllProblems error:", error);
    return res.status(500).json({
      success: false,
      error: "Error while fetching problems.",
    });
  }
};

export const getProblemById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const problem = await getProblemByIdService(id);

  if (!problem) {
    return res.status(404).json({
      success: false,
      error: "Problem not found.",
    });
  }

  return res.status(200).json({
    success: true,
    message: "Problem fetched successfully.",
    problem,
  });
});

export const updateProblem = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const existing = await getProblemByIdService(id);

  if (!existing) {
    return res.status(404).json({
      success: false,
      error: "Problem not found.",
    });
  }

  const { referenceSolutions, testcases, ...rest } = req.body;

  const shouldRevalidate = referenceSolutions || testcases;

  if (shouldRevalidate) {
    const solutionsToTest = referenceSolutions ?? existing.referenceSolutions;
    const casesToTest = testcases ?? existing.testcases;

    for (const [language, solutionCode] of Object.entries(solutionsToTest)) {
      const languageId = getJudge0LanguageId(language);

      if (!languageId) {
        return res.status(400).json({
          success: false,
          error: `Language "${language}" is not supported.`,
        });
      }

      const submissions = casesToTest.map(({ input, output }) => ({
        source_code: solutionCode,
        language_id: languageId,
        stdin: input,
        expected_output: output,
      }));

      const submissionResults = await submitBatch(submissions);
      const tokens = submissionResults.map((r) => r.token);
      const results = await pollBatchResults(tokens);

      for (let i = 0; i < results.length; i++) {
        if (results[i].status.id !== 3) {
          return res.status(400).json({
            success: false,
            error: `Test case ${i + 1} failed for language "${language}".`,
            details: {
              status: results[i].status.description,
              stdout: results[i].stdout || null,
              stderr: results[i].stderr || null,
              expected: casesToTest[i].output,
            },
          });
        }
      }
    }
  }

  const updated = await updateProblemService(id, {
    ...rest,
    ...(referenceSolutions && { referenceSolutions }),
    ...(testcases && { testcases }),
  });

  await invalidateProblemListCaches();

  return res.status(200).json({
    success: true,
    message: "Problem updated successfully.",
    problem: updated,
  });
});

export const deleteProblem = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const existing = await getProblemByIdService(id);

  if (!existing) {
    return res.status(404).json({
      success: false,
      error: "Problem not found.",
    });
  }

  await deleteProblemService(id);

  return res.status(200).json({
    success: true,
    message: "Problem deleted successfully.",
  });
});

export const getAllProblemsSolvedByUser = asyncHandler(async (req, res) => {
  const problems = await getSolvedProblemsService(req.user.id);

  return res.status(200).json({
    success: true,
    message: "Solved problems fetched successfully.",
    count: problems.length,
    problems,
  });
});
const invalidateProblemListCaches = async () => {
  try {
    const { default: redis } = await import("../config/redis.js");
    let cursor = 0;
    do {
      const reply = await redis.scan(cursor, {
        MATCH: "problems:all:*",
        COUNT: 100,
      });
      cursor = reply.cursor;
      if (reply.keys.length) await redis.unlink(reply.keys);
    } while (cursor !== 0);
  } catch (err) {
    console.warn("Cache invalidation warning:", err.message);
  }
};
