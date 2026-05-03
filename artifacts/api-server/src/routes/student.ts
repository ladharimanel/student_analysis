import { Router, type IRouter } from "express";
import {
  GetStudentProfileResponse,
  GetStudentScoresResponse,
  GetScoreHistoryResponse,
  GetSubjectsResponse,
  GetWeeklyEngagementResponse,
  GetStudyTimeDistributionResponse,
  GetStudentPredictionsResponse,
  GetScoreHistoryQueryParams,
} from "@workspace/api-zod";
import {
  getAnalysisData,
  getScoreHistory,
  getStudentScores,
  computeSubjectStats,
  computeWeeklyEngagement,
  computePredictions,
} from "../lib/studentData.js";

const router: IRouter = Router();

router.get("/student/profile", async (req, res): Promise<void> => {
  const analysis = getAnalysisData();
  const profile = GetStudentProfileResponse.parse({
    user_id: analysis.user_id,
    name: analysis.student_name,
    gender: analysis.student_gender,
    total_exercises: analysis.total_exercises,
    average_stars: analysis.average_stars,
    average_mistakes: analysis.average_mistakes,
    completion_rate: analysis.completion_rate,
    average_focus_score: analysis.average_focus_score,
    average_success_rate_stars: analysis.average_success_rate_stars,
    average_success_rate_time: analysis.average_success_rate_time,
    average_mistake_percentage: analysis.average_mistake_percentage,
    total_usage_time: analysis.Total_usage_time,
    total_exercise_time: analysis.Total_exercise_time,
    daily_study_time: analysis.Daily_study_time,
    daily_exercise_time: analysis.Daily_exercise_time,
    preferred_study_time: analysis.preferred_study_time,
    preferred_study_day: analysis.Preferred_study_day,
    general_consistency: analysis.General_Consistency,
    general_analysis: analysis.General_Analysis,
    mistakes_analysis: analysis.Mistakes_Analysis,
    stars_analysis: analysis.Stars_Analysis,
    exercise_weekly_engagement: analysis.Exercise_Weekly_Engagment,
    user_engagement: analysis.User_engagment,
    average_session_study_time: analysis.Average_session_study_time,
    average_session_exercise_time: analysis.Average_session_exercise_time,
  });
  res.json(profile);
});

router.get("/student/scores", async (req, res): Promise<void> => {
  const stats = computeSubjectStats();
  res.json(GetStudentScoresResponse.parse(stats));
});

router.get("/student/score-history", async (req, res): Promise<void> => {
  const queryParsed = GetScoreHistoryQueryParams.safeParse(req.query);
  const subjectId = queryParsed.success ? queryParsed.data.subject_id : undefined;
  const limit = queryParsed.success ? queryParsed.data.limit : undefined;

  const scores = getStudentScores();
  let filtered = scores;

  if (subjectId != null) {
    filtered = scores.filter(s => s.subject_id === subjectId);
  }

  const sorted = filtered
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    .slice(0, limit ?? filtered.length);

  const result = sorted.map(s => ({
    id: s.id,
    date: s.created_at,
    score: s.score,
    stars: s.stars,
    nb_mistakes: s.global_mistakes,
    is_done: s.is_done,
    time_seconds: s.attempt_time,
    subject_id: s.subject_id,
    subject_name: s.subject_name,
    chapter_name: s.chapter_name,
  }));

  res.json(GetScoreHistoryResponse.parse(result));
});

router.get("/student/subjects", async (req, res): Promise<void> => {
  const stats = computeSubjectStats();
  const subjects = stats.map(s => ({
    subject_id: s.subject_id,
    subject_name: s.subject_name,
    completion_rate: s.completion_rate,
    avg_stars: s.avg_stars,
    strengths: s.strengths,
    difficulties: s.difficulties,
    total_exercises: s.total_attempts,
  }));
  res.json(GetSubjectsResponse.parse(subjects));
});

router.get("/student/weekly-engagement", async (req, res): Promise<void> => {
  const engagement = computeWeeklyEngagement();
  res.json(GetWeeklyEngagementResponse.parse(engagement));
});

router.get("/student/study-time", async (req, res): Promise<void> => {
  const analysis = getAnalysisData();
  const studyTime = analysis.User_study_time ?? { Night: 0, Afternoon: 0, Morning: 0 };
  const studyDays = analysis.User_study_days ?? { "Week-day": 0, "Week-end": 0, Holiday: 0 };

  const result = GetStudyTimeDistributionResponse.parse({
    morning: studyTime.Morning ?? 0,
    afternoon: studyTime.Afternoon ?? 0,
    night: studyTime.Night ?? 0,
    weekday: studyDays["Week-day"] ?? 0,
    weekend: studyDays["Week-end"] ?? 0,
    holiday: studyDays.Holiday ?? 0,
  });
  res.json(result);
});

router.get("/student/predictions", async (req, res): Promise<void> => {
  const predictions = computePredictions();
  res.json(GetStudentPredictionsResponse.parse(predictions));
});

export default router;
