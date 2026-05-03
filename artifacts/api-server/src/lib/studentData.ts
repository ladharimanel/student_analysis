import { readFileSync } from "fs";
import { join } from "path";

const ASSETS_DIR = join(process.cwd(), "../../attached_assets");

export interface ScoreHistoryRaw {
  id: number;
  user_id: number;
  question_group_id: number;
  score: number;
  time: number;
  is_done: boolean;
  nb_mistakes: number;
  time_seconds: number;
  stars: number;
  total_time: number;
  validated_at: string | null;
  attempt_mistakes: number;
  global_mistakes: number;
  created_at: string;
  updated_at: string;
}

export interface StudentScoreRaw {
  id: number;
  question_group_id: number;
  chapter_type_id: number;
  score: number;
  global_time: number;
  local_time: number;
  attempt_time: number;
  global_mistakes: number;
  local_mistakes: number;
  attempt_mistakes: number;
  is_done: boolean;
  stars: number;
  subject_id: number;
  subject_name: string;
  chapter_id: number;
  chapter_name: string;
  best_time_on_seconds: number;
  avg_time_on_seconds: number;
  worst_time_on_seconds: number;
  difficulty_level: string;
  validated_at: string | null;
  created_at: string;
  updated_at: string;
  last_attempt_at: string;
}

function parseCsv(content: string): Record<string, string>[] {
  const lines = content.trim().split("\n");
  const headers = lines[0].replace(/^\uFEFF/, "").split(",").map(h => h.trim());
  return lines.slice(1).map(line => {
    const values: string[] = [];
    let current = "";
    let inQuotes = false;
    for (const ch of line) {
      if (ch === '"') { inQuotes = !inQuotes; }
      else if (ch === "," && !inQuotes) { values.push(current); current = ""; }
      else { current += ch; }
    }
    values.push(current);
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => { obj[h] = (values[i] ?? "").trim(); });
    return obj;
  });
}

function loadCsv(filename: string) {
  const content = readFileSync(join(ASSETS_DIR, filename), "utf-8");
  return parseCsv(content);
}

function loadJson(filename: string) {
  const content = readFileSync(join(ASSETS_DIR, filename), "utf-8");
  return JSON.parse(content);
}

let _scoreHistory: ScoreHistoryRaw[] | null = null;
let _studentScores: StudentScoreRaw[] | null = null;
let _analysisData: any = null;

export function getScoreHistory(): ScoreHistoryRaw[] {
  if (_scoreHistory) return _scoreHistory;
  const raw = loadCsv("student_score_histories_1777804248544.csv");
  _scoreHistory = raw.map(r => ({
    id: parseInt(r.id),
    user_id: parseInt(r.user_id),
    question_group_id: parseInt(r.question_group_id),
    score: parseFloat(r.score) || 0,
    time: parseFloat(r.time) || 0,
    is_done: r.is_done === "true",
    nb_mistakes: parseInt(r.nb_mistakes) || 0,
    time_seconds: parseFloat(r.time_seconds) || 0,
    stars: parseInt(r.stars) || 0,
    total_time: parseFloat(r.total_time) || 0,
    validated_at: r.validated_at || null,
    attempt_mistakes: parseInt(r.attempt_mistakes) || 0,
    global_mistakes: parseInt(r.global_mistakes) || 0,
    created_at: r.created_at,
    updated_at: r.updated_at,
  }));
  return _scoreHistory;
}

export function getStudentScores(): StudentScoreRaw[] {
  if (_studentScores) return _studentScores;
  const raw = loadCsv("student_scores_1777804248547.csv");
  _studentScores = raw.map(r => ({
    id: parseInt(r.id),
    question_group_id: parseInt(r.question_group_id),
    chapter_type_id: parseInt(r.chapter_type_id),
    score: parseFloat(r.score) || 0,
    global_time: parseFloat(r.global_time) || 0,
    local_time: parseFloat(r.local_time) || 0,
    attempt_time: parseFloat(r.attempt_time) || 0,
    global_mistakes: parseInt(r.global_mistakes) || 0,
    local_mistakes: parseInt(r.local_mistakes) || 0,
    attempt_mistakes: parseInt(r.attempt_mistakes) || 0,
    is_done: r.is_done === "True" || r.is_done === "true",
    stars: parseInt(r.stars) || 0,
    subject_id: parseInt(r.subject_id),
    subject_name: r.subject_name,
    chapter_id: parseInt(r.chapter_id),
    chapter_name: r.chapter_name,
    best_time_on_seconds: parseFloat(r.best_time_on_seconds) || 0,
    avg_time_on_seconds: parseFloat(r.avg_time_on_seconds) || 0,
    worst_time_on_seconds: parseFloat(r.worst_time_on_seconds) || 0,
    difficulty_level: r.difficulty_level,
    validated_at: r.validated_at || null,
    created_at: r.created_at,
    updated_at: r.updated_at,
    last_attempt_at: r.last_attempt_at,
  }));
  return _studentScores;
}

export function getAnalysisData(): any {
  if (_analysisData) return _analysisData;
  const raw = loadJson("analysis_results_1777804352644.json");
  _analysisData = raw.student_analysis;
  return _analysisData;
}

export function computeSubjectStats() {
  const scores = getStudentScores();
  const bySubject = new Map<number, StudentScoreRaw[]>();
  for (const s of scores) {
    if (!bySubject.has(s.subject_id)) bySubject.set(s.subject_id, []);
    bySubject.get(s.subject_id)!.push(s);
  }

  const analysis = getAnalysisData();

  return Array.from(bySubject.entries()).map(([subjectId, items]) => {
    const subjectName = items[0].subject_name;
    const total = items.length;
    const completed = items.filter(i => i.is_done).length;
    const avgScore = items.reduce((s, i) => s + i.score, 0) / total;
    const avgStars = items.reduce((s, i) => s + i.stars, 0) / total;
    const avgMistakes = items.reduce((s, i) => s + i.global_mistakes, 0) / total;
    const completionRate = (completed / total) * 100;

    const strengthsKey = `${subjectName} Strengths`;
    const difficultiesKey = `${subjectName} Difficulties`;
    const strengths = analysis[strengthsKey] ?? "No Strengths";
    const difficulties = analysis[difficultiesKey] ?? "None";

    return {
      subject_id: subjectId,
      subject_name: subjectName,
      total_attempts: total,
      completed_attempts: completed,
      avg_score: Math.round(avgScore * 100) / 100,
      avg_stars: Math.round(avgStars * 100) / 100,
      avg_mistakes: Math.round(avgMistakes * 100) / 100,
      completion_rate: Math.round(completionRate * 100) / 100,
      strengths,
      difficulties,
    };
  });
}

export function computeWeeklyEngagement() {
  const history = getScoreHistory();
  const byWeek = new Map<string, ScoreHistoryRaw[]>();

  for (const h of history) {
    const date = new Date(h.created_at);
    const year = date.getFullYear();
    const startOfYear = new Date(year, 0, 1);
    const weekNum = Math.ceil(((date.getTime() - startOfYear.getTime()) / 86400000 + startOfYear.getDay() + 1) / 7);
    const weekKey = `${year}-W${String(weekNum).padStart(2, "0")}`;
    if (!byWeek.has(weekKey)) byWeek.set(weekKey, []);
    byWeek.get(weekKey)!.push(h);
  }

  return Array.from(byWeek.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([week, items]) => ({
      week,
      exercises_count: items.length,
      completed_count: items.filter(i => i.is_done).length,
      avg_stars: Math.round((items.reduce((s, i) => s + i.stars, 0) / items.length) * 100) / 100,
      total_time_seconds: items.reduce((s, i) => s + i.time_seconds, 0),
    }));
}

export function computePredictions() {
  const subjectStats = computeSubjectStats();
  const history = getScoreHistory();

  return subjectStats.map(subject => {
    const recent = history
      .filter(h => h.is_done)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    const recentStars = recent.slice(-20).map(h => h.stars);
    const n = recentStars.length;

    let slope = 0;
    if (n > 1) {
      const sumX = recentStars.reduce((s, _, i) => s + i, 0);
      const sumY = recentStars.reduce((s, v) => s + v, 0);
      const sumXY = recentStars.reduce((s, v, i) => s + i * v, 0);
      const sumX2 = recentStars.reduce((s, _, i) => s + i * i, 0);
      slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    }

    const currentAvg = subject.avg_stars;
    const predicted = Math.min(3, Math.max(0, currentAvg + slope * 10));
    const trend = slope > 0.02 ? "improving" : slope < -0.02 ? "declining" : "stable";
    const confidence = Math.min(95, Math.max(50, 70 + n));

    let recommendation = "";
    if (trend === "declining") {
      recommendation = "Focus on increasing practice frequency. Review mistakes and try simpler exercises first.";
    } else if (trend === "stable") {
      recommendation = "Maintain current pace and gradually attempt harder difficulty levels.";
    } else {
      recommendation = "Excellent progress! Challenge yourself with more difficult exercises.";
    }

    return {
      subject_id: subject.subject_id,
      subject_name: subject.subject_name,
      current_avg_stars: Math.round(currentAvg * 100) / 100,
      predicted_avg_stars: Math.round(predicted * 100) / 100,
      trend,
      confidence,
      recommendation,
    };
  });
}
