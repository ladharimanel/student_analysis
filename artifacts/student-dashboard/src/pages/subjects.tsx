import { useGetStudentScores, useGetSubjects } from "@workspace/api-client-react";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell
} from "recharts";
import { Star, CheckCircle, AlertCircle, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

function Skeleton({ className }: { className?: string }) {
  return <div className={cn("bg-muted animate-pulse rounded-md", className)} />;
}

function StarBar({ value, max = 3 }: { value: number; max?: number }) {
  return (
    <div className="flex items-center gap-1.5">
      <div className="flex gap-0.5">
        {Array.from({ length: max }).map((_, i) => (
          <Star key={i} className={cn("w-3.5 h-3.5", i < Math.round(value) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30")} />
        ))}
      </div>
      <span className="text-sm font-medium">{value.toFixed(2)}</span>
    </div>
  );
}

function ProgressBar({ value, color = "bg-primary" }: { value: number; color?: string }) {
  return (
    <div className="h-2 bg-muted rounded-full overflow-hidden w-full">
      <div
        className={cn("h-full rounded-full transition-all duration-700", color)}
        style={{ width: `${Math.min(100, value)}%` }}
      />
    </div>
  );
}

function Badge({ text, variant }: { text: string; variant: "strength" | "difficulty" }) {
  if (!text || text.includes("No Strengths") || text.includes("None")) return null;
  const items = text.split(",").map(s => s.trim()).filter(Boolean);
  return (
    <>
      {items.map(item => (
        <span key={item} className={cn("inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium",
          variant === "strength" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
        )}>
          {variant === "strength" ? <CheckCircle className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
          {item.replace(/_/g, " ")}
        </span>
      ))}
    </>
  );
}

const COLORS = ["hsl(172,66%,25%)", "hsl(35,92%,55%)", "hsl(200,40%,40%)", "hsl(330,60%,50%)", "hsl(280,50%,40%)"];

export default function Subjects() {
  const { data: scores, isLoading: scoresLoading } = useGetStudentScores();
  const { data: subjects, isLoading: subjectsLoading } = useGetSubjects();
  const [expanded, setExpanded] = useState<number | null>(null);

  if (scoresLoading || subjectsLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 rounded-xl" />
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
      </div>
    );
  }

  const radarData = (scores ?? []).map(s => ({
    subject: s.subject_name.length > 12 ? s.subject_name.slice(0, 11) + "…" : s.subject_name,
    fullName: s.subject_name,
    completion: Math.round(s.completion_rate),
    stars: Math.round((s.avg_stars / 3) * 100),
    accuracy: Math.max(0, Math.round(100 - (s.avg_mistakes / Math.max(1, s.avg_mistakes + 1)) * 100)),
  }));

  const comparisonData = (scores ?? []).map((s, i) => ({
    name: s.subject_name.length > 10 ? s.subject_name.slice(0, 9) + "…" : s.subject_name,
    completion: Math.round(s.completion_rate),
    fill: COLORS[i % COLORS.length],
  }));

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Subject Performance</h1>
        <p className="text-muted-foreground text-sm mt-1">Detailed breakdown by subject area</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Radar chart */}
        <div className="bg-card border border-card-border rounded-xl p-5">
          <h3 className="font-semibold mb-4">Skills Overview</h3>
          <ResponsiveContainer width="100%" height={280}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="hsl(var(--border))" />
              <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
              <Radar name="Completion" dataKey="completion" stroke="hsl(172,66%,25%)" fill="hsl(172,66%,25%)" fillOpacity={0.2} strokeWidth={2} />
              <Radar name="Stars" dataKey="stars" stroke="hsl(35,92%,55%)" fill="hsl(35,92%,55%)" fillOpacity={0.2} strokeWidth={2} />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
            </RadarChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-6 mt-2">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <div className="w-3 h-0.5 bg-primary" /> Completion %
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <div className="w-3 h-0.5 bg-yellow-500" /> Stars %
            </div>
          </div>
        </div>

        {/* Completion comparison */}
        <div className="bg-card border border-card-border rounded-xl p-5">
          <h3 className="font-semibold mb-4">Completion Rate by Subject</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={comparisonData} layout="vertical" margin={{ left: 10, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} tickFormatter={v => `${v}%`} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} width={60} />
              <Tooltip
                contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }}
                formatter={(v: number) => [`${v}%`, "Completion"]}
              />
              <Bar dataKey="completion" radius={[0, 6, 6, 0]}>
                {comparisonData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Subject cards */}
      <div className="space-y-3">
        {(scores ?? []).map((subject, idx) => {
          const isExpanded = expanded === subject.subject_id;
          const completionColor = subject.completion_rate >= 70 ? "bg-green-500" : subject.completion_rate >= 40 ? "bg-yellow-500" : "bg-red-500";
          return (
            <div key={subject.subject_id} className="bg-card border border-card-border rounded-xl overflow-hidden hover:shadow-md transition-shadow duration-200" data-testid={`subject-card-${subject.subject_id}`}>
              <button
                className="w-full flex items-center gap-4 p-5 text-left"
                onClick={() => setExpanded(isExpanded ? null : subject.subject_id)}
              >
                <div className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
                  style={{ backgroundColor: COLORS[idx % COLORS.length] }}>
                  {(idx + 1)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h3 className="font-semibold text-foreground" lang="ar">{subject.subject_name}</h3>
                    <StarBar value={subject.avg_stars} />
                  </div>
                  <div className="mt-2 space-y-1">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>Completion</span>
                      <span>{subject.completion_rate.toFixed(0)}%</span>
                    </div>
                    <ProgressBar value={subject.completion_rate} color={completionColor} />
                  </div>
                </div>
                <div className="text-muted-foreground">
                  {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </div>
              </button>

              {isExpanded && (
                <div className="px-5 pb-5 border-t border-border pt-4 space-y-4">
                  <div className="grid sm:grid-cols-3 gap-4 text-sm">
                    <div className="bg-muted/50 rounded-lg p-3">
                      <p className="text-muted-foreground text-xs">Total Attempts</p>
                      <p className="font-bold text-lg">{subject.total_attempts}</p>
                    </div>
                    <div className="bg-muted/50 rounded-lg p-3">
                      <p className="text-muted-foreground text-xs">Completed</p>
                      <p className="font-bold text-lg text-green-600">{subject.completed_attempts}</p>
                    </div>
                    <div className="bg-muted/50 rounded-lg p-3">
                      <p className="text-muted-foreground text-xs">Avg Mistakes</p>
                      <p className="font-bold text-lg text-destructive">{subject.avg_mistakes.toFixed(1)}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge text={subject.strengths} variant="strength" />
                    <Badge text={subject.difficulties} variant="difficulty" />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
