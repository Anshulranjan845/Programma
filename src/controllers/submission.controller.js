import { prisma } from "../config/prisma.js";
import {
  getLanguageName,
  pollBatchResults,
  submitBatch,
} from "../utils/judge0.js";
import {
  saveSubmissionService,
  getSubmissionsService,
  getAllSubmissionsService,
} from "../services/submission.service.js";
import { asyncHandler } from "../utils/asynchandler.js";
import { BadRequestError, NotFoundError } from "../utils/error.js";
import { handleAIReview } from "./aiReview.controller.js";

export const executeCode = asyncHandler(async (req, res) => {
  const { problemId } = req.params;
  const { source_code, language_id } = req.body;
  const userId = req.user.id;

  // Validate input
  if (!source_code || !language_id) {
    throw new BadRequestError("source_code and language_id are required.");
  }

  // Fetch problem
  const problem = await prisma.problem.findUnique({
    where: { id: problemId },
  });

  if (!problem) {
    throw new NotFoundError("Problem not found.");
  }

  const testcases = problem.testcases ?? [];
  if (!Array.isArray(testcases)) {
    throw new BadRequestError("Invalid testcases format");
  }

  // Build submissions batch
  const submissions = testcases.map(({ input, output }) => ({
    source_code,
    language_id,
    stdin: input,
    expected_output: output,
  }));

  // Submit to Judge0
  const submissionResults = await submitBatch(submissions);
  const tokens = submissionResults.map((r) => r.token);

  // Poll results
  const results = await pollBatchResults(tokens);

  // Save submission
  const { submission, allPassed, overallStatus } = await saveSubmissionService({
    userId,
    problemId,
    language: getLanguageName(language_id),
    sourceCode: {
      code: source_code,
      languageId: language_id,
    },
    results,
    testcases: problem.testcases,
  });

  // Format results
  const testCaseResults = results.map((r, i) => ({
    testCase: i + 1,
    passed: r.status.id === 3,
    status: r.status?.description ?? "Unknown",
    stdout: r.stdout ?? null,
    expected: problem.testcases[i].output,
    stderr: r.stderr ?? null,
    compileOutput: r.compile_output ?? null,
    memory: r.memory ?? null,
    time: r.time ?? null,
  }));

  //@returns {Promise<Object>} AI-generated review of the submission.

  const aiReview = await handleAIReview(
    problem,
    source_code,
    (language = getLanguageName(language_id)),
    overallStatus,
    results,
  );
  res.status(200).json({
    success: true,
    message: allPassed ? "All test cases passed." : "Some test cases failed.",
    overallStatus,
    allPassed,
    language: getLanguageName(language_id),
    submissionId: submission.id,
    testCaseResults,
    aiReview,
    summary: {
      total: results.length,
      passed: testCaseResults.filter((t) => t.passed).length,
      failed: testCaseResults.filter((t) => !t.passed).length,
    },
  });
});

export const getSubmissions = asyncHandler(async (req, res) => {
  const { problemId } = req.params;

  const submissions = await getSubmissionsService(req.user.id, problemId);

  res.status(200).json({
    success: true,
    message: "Submissions fetched successfully.",
    count: submissions.length,
    submissions,
  });
});
export const getAllSubmissions = asyncHandler(async (req, res) => {
  const submissions = await getAllSubmissionsService(req.user.id);

  res.status(200).json({
    success: true,
    message: "Submissions fetched successfully.",
    count: submissions.length,
    submissions,
  });
});
