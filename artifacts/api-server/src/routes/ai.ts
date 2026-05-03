import { Router, type IRouter } from "express";
import { AiChatBody } from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";
import {
  getAnalysisData,
  computeSubjectStats,
  computeWeeklyEngagement,
  computePredictions,
} from "../lib/studentData.js";

const router: IRouter = Router();

const SYSTEM_PROMPT = `You are an intelligent educational analytics assistant for a student named Chayma. You have access to Chayma's complete learning data including scores, progress, mistakes, and performance across subjects: Mathematics (رياضيات), French (Français), Arabic (عربية), and Science (إيقاظ علمي).

You can analyze the data and provide insights. When the user asks you to generate a chart or diagram, you MUST respond with a JSON block in this exact format at the END of your message:
CHART_DATA:{"type":"bar|line|pie|radar","title":"Chart Title","data":[{"label":"Label","value":number,"secondary":null}],"x_label":"X Axis","y_label":"Y Axis"}

Rules:
- Always be encouraging and supportive
- Provide specific, data-driven insights
- When predicting progress, use the trend data available
- Support Arabic, French, and English questions
- For chart requests, ALWAYS include the CHART_DATA block
- Keep responses concise and actionable`;

router.post("/ai/chat", async (req, res): Promise<void> => {
  const parsed = AiChatBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { message, history = [] } = parsed.data;

  // Build context data
  const analysis = getAnalysisData();
  const subjectStats = computeSubjectStats();
  const predictions = computePredictions();
  const weeklyEngagement = computeWeeklyEngagement();

  const contextData = `
STUDENT DATA CONTEXT:
Student: ${analysis.student_name} (User ID: ${analysis.user_id})
Total Exercises: ${analysis.total_exercises}
Average Stars: ${analysis.average_stars}/3
Completion Rate: ${analysis.completion_rate}%
Average Mistakes: ${analysis.average_mistakes}
Focus Score: ${analysis.average_focus_score}%
Preferred Study Time: ${analysis.preferred_study_time}
Consistency: ${analysis.General_Consistency}
Total Study Time: ${analysis.Total_usage_time} minutes

SUBJECT PERFORMANCE:
${subjectStats.map(s => `- ${s.subject_name}: ${s.avg_stars.toFixed(2)}/3 stars, ${s.completion_rate.toFixed(0)}% completion, ${s.avg_mistakes.toFixed(1)} avg mistakes, Strengths: ${s.strengths}, Difficulties: ${s.difficulties}`).join("\n")}

PREDICTIONS:
${predictions.map(p => `- ${p.subject_name}: Current ${p.current_avg_stars}/3 → Predicted ${p.predicted_avg_stars}/3 (${p.trend}), ${p.confidence}% confidence`).join("\n")}

WEEKLY ENGAGEMENT (Last 5 weeks):
${weeklyEngagement.slice(-5).map(w => `- Week ${w.week}: ${w.exercises_count} exercises, ${w.completed_count} completed, ${w.avg_stars.toFixed(1)} avg stars`).join("\n")}

General Analysis: ${analysis.General_Analysis}
Stars Analysis: ${analysis.Stars_Analysis}
Mistakes Analysis: ${analysis.Mistakes_Analysis}
`;

  const messages: Array<{ role: "user" | "assistant" | "system"; content: string }> = [
    { role: "system", content: SYSTEM_PROMPT + "\n\n" + contextData },
    ...history.map(h => ({ role: h.role as "user" | "assistant", content: h.content })),
    { role: "user", content: message },
  ];

  const completion = await openai.chat.completions.create({
    model: "gpt-5.4",
    max_completion_tokens: 1024,
    messages,
  });

  const rawResponse = completion.choices[0]?.message?.content ?? "I'm sorry, I couldn't generate a response.";

  // Parse chart data if present
  let responseMessage = rawResponse;
  let chart = null;

  const chartMatch = rawResponse.match(/CHART_DATA:(\{[\s\S]*\})$/);
  if (chartMatch) {
    try {
      chart = JSON.parse(chartMatch[1]);
      responseMessage = rawResponse.replace(/CHART_DATA:[\s\S]*$/, "").trim();
    } catch {
      // Ignore parse errors
    }
  }

  res.json({ message: responseMessage, chart });
});

export default router;
