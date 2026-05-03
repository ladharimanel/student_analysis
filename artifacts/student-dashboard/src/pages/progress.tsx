import {
  useGetScoreHistory, useGetWeeklyEngagement, useGetStudentPredictions, useGetStudentScores,
  getGetScoreHistoryQueryKey
} from "@workspace/api-client-react";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ReferenceLine, Cell
} from "recharts";
import { TrendingUp, TrendingDown, Minus, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

function Skeleton({ className }: { className?: string }) {
  return <div className={cn("bg-muted animate-pulse rounded-md", className)} />;
}

const COLORS = ["hsl(172,66%,25%)", "hsl(35,92%,55%)", "hsl(200,40%,40%)", "hsl(330,60%,50%)", "hsl(280,50%,40%)"];

function TrendIcon({ trend }: { trend: string }) {
  if (trend === "improving") return <TrendingUp className="w-4 h-4 text-green-500" />;
  if (trend === "declining") return <TrendingDown className="w-4 h-4 text-destructive" />;
  return <Minus className="w-4 h-4 text-yellow-500" />;
}

function TrendBadge({ trend }: { trend: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium",
      trend === "improving" ? "bg-green-100 text-green-700" :
        trend === "declining" ? "bg-red-100 text-red-700" :
          "bg-yellow-100 text-yellow-700"
    )}>
      <TrendIcon trend={trend} />
      {trend.charAt(0).toUpperCase() + trend.slice(1)}
    </span>
  );
}

export default function Progress() {
  const { data: predictions, isLoading: predLoading } = useGetStudentPredictions();
  const { data: weekly, isLoading: weeklyLoading } = useGetWeeklyEngagement();
  const { data: subjects } = useGetStudentScores();
  const [selectedSubject, setSelectedSubject] = useState<number | undefined>(undefined);

  const { data: history, isLoading: historyLoading } = useGetScoreHistory(
    selectedSubject != null ? { subject_id: selectedSubject } : {},
    { query: { queryKey: getGetScoreHistoryQueryKey(selectedSubject != null ? { subject_id: selectedSubject } : {}) } }
  );

  const historyData = (history ?? []).map((h, i) => ({
    index: i + 1,
    date: new Date(h.date).toLocaleDateString("en-GB", { month: "short", day: "numeric" }),
    stars: h.stars,
    mistakes: h.nb_mistakes,
    score: h.score,
    done: h.is_done ? 1 : 0,
  }));

  const weeklyData = (weekly ?? []).slice(-12).map(w => ({
    week: w.week.replace(/^\d{4}-/, ""),
    exercises: w.exercises_count,
    completed: w.completed_count,
    stars: w.avg_stars,
  }));

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Progress & Predictions</h1>
        <p className="text-muted-foreground text-sm mt-1">Track Chayma's learning trajectory and future outlook</p>
      </div>

      {/* Prediction cards */}
      <div>
        <h2 className="font-semibold text-foreground mb-3">Semester Predictions by Subject</h2>
        {predLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-40 rounded-xl" />)}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {(predictions ?? []).map((p, idx) => (
              <div key={p.subject_id} className="bg-card border border-card-border rounded-xl p-4 hover:shadow-md transition-shadow" data-testid={`prediction-${p.subject_id}`}>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-sm text-foreground leading-tight" lang="ar">{p.subject_name}</h3>
                  <TrendBadge trend={p.trend} />
                </div>
                <div className="mt-3 flex items-end gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Current</p>
                    <div className="flex items-center gap-0.5 mt-0.5">
                      {Array.from({ length: 3 }).map((_, i) => (
                        <Star key={i} className={cn("w-4 h-4", i < Math.round(p.current_avg_stars) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30")} />
                      ))}
                      <span className="text-sm font-bold ml-1">{p.current_avg_stars.toFixed(2)}</span>
                    </div>
                  </div>
                  <div className="text-muted-foreground text-lg">→</div>
                  <div>
                    <p className="text-xs text-muted-foreground">Predicted</p>
                    <div className="flex items-center gap-0.5 mt-0.5">
                      {Array.from({ length: 3 }).map((_, i) => (
                        <Star key={i} className={cn("w-4 h-4", i < Math.round(p.predicted_avg_stars) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30")} />
                      ))}
                      <span className={cn("text-sm font-bold ml-1",
                        p.predicted_avg_stars > p.current_avg_stars ? "text-green-600" : p.predicted_avg_stars < p.current_avg_stars ? "text-destructive" : ""
                      )}>{p.predicted_avg_stars.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
                <div className="mt-3 text-xs text-muted-foreground leading-relaxed">{p.recommendation}</div>
                <div className="mt-2 text-xs text-muted-foreground">Confidence: <span className="font-medium text-foreground">{p.confidence}%</span></div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Score history with subject filter */}
      <div className="bg-card border border-card-border rounded-xl p-5">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
          <h3 className="font-semibold">Score History</h3>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              className={cn("text-xs px-3 py-1.5 rounded-lg border transition-colors", selectedSubject === undefined ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted")}
              onClick={() => setSelectedSubject(undefined)}
              data-testid="filter-all"
            >
              All Subjects
            </button>
            {(subjects ?? []).map(s => (
              <button
                key={s.subject_id}
                className={cn("text-xs px-3 py-1.5 rounded-lg border transition-colors", selectedSubject === s.subject_id ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted")}
                onClick={() => setSelectedSubject(s.subject_id)}
                data-testid={`filter-subject-${s.subject_id}`}
              >
                {s.subject_name.length > 12 ? s.subject_name.slice(0, 11) + "…" : s.subject_name}
              </button>
            ))}
          </div>
        </div>
        {historyLoading ? <Skeleton className="h-56" /> : (
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={historyData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} interval={Math.floor(historyData.length / 8)} />
              <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="stars" stroke="hsl(var(--chart-1))" strokeWidth={2} dot={{ r: 2 }} name="Stars" />
              <Line type="monotone" dataKey="mistakes" stroke="hsl(var(--chart-4))" strokeWidth={2} dot={{ r: 2 }} name="Mistakes" />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Weekly engagement bar */}
      <div className="bg-card border border-card-border rounded-xl p-5">
        <h3 className="font-semibold mb-4">Weekly Exercise Activity</h3>
        {weeklyLoading ? <Skeleton className="h-52" /> : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={weeklyData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="week" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
              <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="exercises" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} name="Total Exercises" />
              <Bar dataKey="completed" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} name="Completed" />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
