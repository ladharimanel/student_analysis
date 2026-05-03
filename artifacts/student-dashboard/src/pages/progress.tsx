import {
  useGetScoreHistory,
  useGetWeeklyEngagement,
  useGetStudentPredictions,
  useGetStudentScores,
  getGetScoreHistoryQueryKey,
} from "@workspace/api-client-react";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, Cell, ReferenceLine
} from "recharts";
import { TrendingUp, TrendingDown, Minus, Star, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

function Skeleton({ className }: { className?: string }) {
  return <div className={cn("bg-muted animate-pulse rounded-md", className)} />;
}

function TrendPill({ trend }: { trend: string }) {
  const config = {
    improving: { label: "Improving", color: "bg-green-100 text-green-700 border-green-200", icon: TrendingUp },
    declining: { label: "Declining", color: "bg-red-100 text-red-700 border-red-200", icon: TrendingDown },
    stable: { label: "Stable", color: "bg-yellow-100 text-yellow-700 border-yellow-200", icon: Minus },
  } as const;
  const key = trend as keyof typeof config;
  const { label, color, icon: Icon } = config[key] ?? config.stable;
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full border", color)}>
      <Icon className="w-3 h-3" /> {label}
    </span>
  );
}

function getPredictionNote(trend: string, current: number, predicted: number) {
  const diff = predicted - current;
  if (trend === "improving") return `Expected to improve by ${Math.abs(diff).toFixed(2)} stars by end of semester. Keep up the good work!`;
  if (trend === "declining") return `At current pace, performance may slip slightly. More regular practice could turn this around.`;
  return `Performance is expected to remain steady. Consistent practice will help maintain this level.`;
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

  const weeklyData = (weekly ?? []).slice(-12).map(w => ({
    week: w.week.split("-").slice(1).join("/"),
    completed: w.completed_count,
    total: w.exercises_count,
  }));

  const historyData = (history ?? []).slice(-30).map((h, i) => ({
    i: i + 1,
    date: new Date(h.date).toLocaleDateString("en-GB", { month: "short", day: "numeric" }),
    stars: h.stars,
    done: h.is_done ? 1 : 0,
  }));

  const improving = (predictions ?? []).filter(p => p.trend === "improving").length;
  const declining = (predictions ?? []).filter(p => p.trend === "declining").length;
  const stable = (predictions ?? []).filter(p => p.trend === "stable").length;

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Learning Progress</h1>
        <p className="text-muted-foreground text-sm mt-1">How Chayma has been progressing and what to expect</p>
      </div>

      {/* Simple summary */}
      {!predLoading && (predictions ?? []).length > 0 && (
        <div className="bg-card border border-card-border rounded-xl p-5">
          <div className="flex items-start gap-2 mb-3">
            <Info className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
            <p className="text-sm text-foreground font-medium">End-of-semester outlook</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {improving > 0 && (
              <div className="flex items-center gap-1.5 text-sm text-green-700 bg-green-50 border border-green-200 px-3 py-1.5 rounded-lg">
                <TrendingUp className="w-4 h-4" />
                <strong>{improving}</strong> subject{improving !== 1 ? "s" : ""} expected to improve
              </div>
            )}
            {stable > 0 && (
              <div className="flex items-center gap-1.5 text-sm text-yellow-700 bg-yellow-50 border border-yellow-200 px-3 py-1.5 rounded-lg">
                <Minus className="w-4 h-4" />
                <strong>{stable}</strong> subject{stable !== 1 ? "s" : ""} expected to stay stable
              </div>
            )}
            {declining > 0 && (
              <div className="flex items-center gap-1.5 text-sm text-red-700 bg-red-50 border border-red-200 px-3 py-1.5 rounded-lg">
                <TrendingDown className="w-4 h-4" />
                <strong>{declining}</strong> subject{declining !== 1 ? "s" : ""} may need extra attention
              </div>
            )}
          </div>
        </div>
      )}

      {/* Prediction cards */}
      <div>
        <h2 className="font-semibold text-foreground mb-3">Subject Outlook</h2>
        {predLoading ? (
          <div className="grid sm:grid-cols-2 gap-3">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-36 rounded-xl" />)}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {(predictions ?? []).map((p) => {
              const note = getPredictionNote(p.trend, p.current_avg_stars, p.predicted_avg_stars);
              const bgColor = p.trend === "improving" ? "bg-green-50 border-green-200" :
                p.trend === "declining" ? "bg-red-50 border-red-200" : "bg-card border-card-border";
              return (
                <div key={p.subject_id} className={cn("border rounded-xl p-4 space-y-3", bgColor)}>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-semibold text-sm" lang="ar">{p.subject_name}</span>
                    <TrendPill trend={p.trend} />
                  </div>
                  <div className="flex items-center gap-5">
                    <div>
                      <p className="text-xs text-muted-foreground">Now</p>
                      <div className="flex gap-0.5 mt-1">
                        {Array.from({ length: 3 }).map((_, i) => (
                          <Star key={i} className={cn("w-4 h-4", i < Math.round(p.current_avg_stars) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/25")} />
                        ))}
                      </div>
                    </div>
                    <span className="text-muted-foreground text-lg">→</span>
                    <div>
                      <p className="text-xs text-muted-foreground">End of semester</p>
                      <div className="flex gap-0.5 mt-1">
                        {Array.from({ length: 3 }).map((_, i) => (
                          <Star key={i} className={cn("w-4 h-4", i < Math.round(p.predicted_avg_stars) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/25")} />
                        ))}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{note}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Weekly practice trend */}
      <div className="bg-card border border-card-border rounded-xl p-5">
        <h3 className="font-semibold mb-1">Weekly Practice</h3>
        <p className="text-xs text-muted-foreground mb-4">Number of exercises Chayma completed each week</p>
        {weeklyLoading ? <Skeleton className="h-48" /> : (
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={weeklyData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis dataKey="week" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                formatter={(v: number, name: string) => [v, name === "completed" ? "Exercises done" : "Total assigned"]}
              />
              <Bar dataKey="total" fill="hsl(var(--muted))" radius={[4, 4, 0, 0]} name="total" />
              <Bar dataKey="completed" fill="hsl(172,66%,28%)" radius={[4, 4, 0, 0]} name="completed" />
            </BarChart>
          </ResponsiveContainer>
        )}
        <div className="flex gap-4 mt-3 justify-center">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <div className="w-3 h-2 rounded-sm bg-muted" /> Available exercises
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <div className="w-3 h-2 rounded-sm bg-primary" /> Completed
          </div>
        </div>
      </div>

      {/* Stars over time */}
      <div className="bg-card border border-card-border rounded-xl p-5">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-2">
          <div>
            <h3 className="font-semibold">Stars Earned Over Time</h3>
            <p className="text-xs text-muted-foreground mt-0.5">Each dot is one exercise — stars show how well it went</p>
          </div>
          <div className="flex gap-1.5 flex-wrap">
            <button
              className={cn("text-xs px-2.5 py-1 rounded-lg border transition-colors",
                selectedSubject === undefined ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted")}
              onClick={() => setSelectedSubject(undefined)}
            >All</button>
            {(subjects ?? []).map(s => (
              <button
                key={s.subject_id}
                className={cn("text-xs px-2.5 py-1 rounded-lg border transition-colors",
                  selectedSubject === s.subject_id ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted")}
                onClick={() => setSelectedSubject(s.subject_id)}
              >
                {s.subject_name.length > 10 ? s.subject_name.slice(0, 9) + "…" : s.subject_name}
              </button>
            ))}
          </div>
        </div>
        {historyLoading ? <Skeleton className="h-48 mt-4" /> : (
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={historyData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="date" tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }}
                interval={Math.max(0, Math.floor(historyData.length / 7) - 1)} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 3]} ticks={[0, 1, 2, 3]} tickFormatter={v => `${v}★`} tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
              <ReferenceLine y={2} stroke="hsl(var(--chart-2))" strokeDasharray="4 4" strokeOpacity={0.5} />
              <Tooltip
                contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                formatter={(v: number) => [`${v} star${v !== 1 ? "s" : ""}`, "Score"]}
                labelFormatter={(l) => `Date: ${l}`}
              />
              <Line type="monotone" dataKey="stars" stroke="hsl(172,66%,28%)" strokeWidth={2}
                dot={{ r: 2, fill: "hsl(172,66%,28%)" }} activeDot={{ r: 4 }} name="Stars" />
            </LineChart>
          </ResponsiveContainer>
        )}
        <p className="text-xs text-muted-foreground mt-2 text-center">Dashed line shows the 2-star target</p>
      </div>
    </div>
  );
}
