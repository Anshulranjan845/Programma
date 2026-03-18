import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const generateSubmissionReview = async (data) => {
  const { problem, submission, results } = data;

  try {
    // 1. Clean up the results data to save tokens
    const simplifiedResults = results
      .map((r) => ({
        status: r.status?.description,
        passed: r.status?.id === 3,
      }))
      .slice(0, 10); // Only send first 10 results to avoid prompt bloat

    const model = ai.models.get("gemini-3-flash");

    const response = await model.generateContent({
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `You are a technical interviewer. Review this code.
          Problem: ${problem.title} (${problem.difficulty})
          Language: ${submission.language}
          Code: ${submission.sourceCode}
          Results: ${JSON.stringify(simplifiedResults)}
          
          Return JSON: { "summary": "", "complexity": {"time": "", "space": ""}, "pros": [], "cons": [], "suggestions": [] }`,
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        // Removed thinkingConfig to ensure cleaner JSON parsing
      },
    });

    // 2. Safety Check
    if (!response.text) {
      throw new Error("AI response was blocked by safety filters.");
    }

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Gemini Review Error:", error.message);
    return { error: "AI Review could not be generated." };
  }
};

export const generateSkillReportService = async (statsData) => {
  try {
    const model = ai.models.get("gemini-3-flash");

    const response = await model.generateContent({
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Coach analysis of student stats: ${JSON.stringify(statsData)}. 
          Return JSON: { "overallLevel": "", "strongTopics": [], "weakTopics": [], "recommendedFocus": "", "motivationalMessage": "" }`,
            },
          ],
        },
      ],
      config: { responseMimeType: "application/json" },
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Gemini Skill Report Error:", error.message);
    return null;
  }
};
