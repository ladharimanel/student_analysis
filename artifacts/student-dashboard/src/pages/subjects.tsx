import { useGetStudentScores } from "@workspace/api-client-react";
import { CheckCircle, AlertTriangle, XCircle, ChevronDown, ChevronUp, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip } from "recharts";

function Skeleton({ className }: { className?: string }) {
  return <div className={cn("bg-muted animate-pulse rounded-md", className)} />;
}

function StatusIcon({ rate }: { rate: number }) {
  if (rate >= 70) return <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />;
  if (rate >= 40) return <AlertTriangle className="w-5 h-5 text-yellow-500 flex-shrink-0" />;
  return <XCircle className="w-5 h-5 text-red-500 flex-shrink-0" />;
}

function getStatusLabel(rate: number) {
  if (rate >= 70) return { label: "Going well", color: "text-green-700 bg-green-50 border-green-200" };
  if (rate >= 40) return { label: "Needs more practice", color: "text-yellow-700 bg-yellow-50 border-yellow-200" };
  return { label: "Needs extra support", color: "text-red-700 bg-red-50 border-red-200" };
}

function getParentTip(subject_name: string, completion_rate: number, avg_stars: number, difficulties: string) {
  if (completion_rate >= 70 && avg_stars >= 2) {
    return `Chayma is performing well in ${subject_name}. Keep encouraging consistency.`;
  }
  if (completion_rate < 40) {
    return `Chayma needs significant support in ${subject_name}. Consider extra revision sessions or asking the teacher for resources.`;
  }
  const hasDiff = difficulties && !difficulties.includes("None") && !difficulties.includes("No ");
  if (hasDiff) {
    return `Chayma has some challenges in ${subject_name}. Review exercises together or ask the teacher about specific topics that need attention.`;
  }
  return `Chayma is making progress in ${subject_name} but could benefit from more regular practice.`;
}

const COLORS = ["hsl(172,66%,25%)", "hsl(35,92%,55%)", "hsl(200,40%,40%)", "hsl(330,60%,50%)", "hsl(280,50%,40%)", "hsl(140,50%,35%)", "hsl(15,80%,45%)"];

export default function Subjects() {
  const { data: scores, isLoading } = useGetStudentScores();
  const [expanded, setExpanded] = useState<number | null>(null);

  const sorted = [...(scores ?? [])].sort((a, b) => b.completion_rate - a.completion_rate);

  const radarData = sorted.map(s => ({
    subject: s.subject_name.length > 12 ? s.subject_name.slice(0, 11) + "…" : s.subject_name,
    score: Math.round(s.completion_rate),
  }));

  const good = sorted.filter(s => s.completion_rate >= 70).length;
  const warning = sorted.filter(s => s.completion_rate >= 40 && s.completion_rate < 70).length;
  const concern = sorted.filter(s => s.completion_rate < 40).length;

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-64" />
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Subject by Subject</h1>
        <p className="text-muted-foreground text-sm mt-1">How Chayma is doing in each school subject</p>
      </div>

      {/* Summary pills */}
      <div className="flex flex-wrap gap-2">
        {good > 0 && (
          <span className="inline-flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-full border bg-green-50 text-green-700 border-green-200">
            <CheckCircle className="w-3.5 h-3.5" /> {good} subject{good !== 1 ? "s" : ""} going well
          </span>
        )}
        {warning > 0 && (
          <span className="inline-flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-full border bg-yellow-50 text-yellow-700 border-yellow-200">
            <AlertTriangle className="w-3.5 h-3.5" /> {warning} need{warning === 1 ? "s" : ""} more practice
          </span>
        )}
        {concern > 0 && (
          <span className="inline-flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-full border bg-red-50 text-red-700 border-red-200">
            <XCircle className="w-3.5 h-3.5" /> {concern} need{concern === 1 ? "s" : ""} extra support
          </span>
        )}
      </div>

      {/* Spider chart */}
      {radarData.length > 0 && (
        <div className="bg-card border border-card-border rounded-xl p-5">
          <h3 className="font-semibold mb-1 text-foreground">At a Glance</h3>
          <p className="text-xs text-muted-foreground mb-4">The wider the shape, the more work Chayma has completed</p>
          <ResponsiveContainer width="100%" height={260}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="hsl(var(--border))" />
              <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
              <Radar dataKey="score" stroke="hsl(172,66%,25%)" fill="hsl(172,66%,25%)" fillOpacity={0.25} strokeWidth={2} />
              <Tooltip
                contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                formatter={(v: number) => [`${v}% completed`, "Progress"]}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Subject cards — sorted best to worst */}
      <div className="space-y-3">
        {sorted.map((subject, idx) => {
          const isOpen = expanded === subject.subject_id;
          const { label, color } = getStatusLabel(subject.completion_rate);
          const tip = getParentTip(subject.subject_name, subject.completion_rate, subject.avg_stars, subject.difficulties);
          const barColor = subject.completion_rate >= 70 ? "bg-green-500" : subject.completion_rate >= 40 ? "bg-yellow-400" : "bg-red-500";

          return (
            <div key={subject.subject_id} className="bg-card border border-card-border rounded-xl overflow-hidden">
              <button
                className="w-full p-5 flex items-center gap-4 text-left hover:bg-muted/30 transition-colors"
                onClick={() => setExpanded(isOpen ? null : subject.subject_id)}
              >
                <StatusIcon rate={subject.completion_rate} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-semibold text-foreground" lang="ar">{subject.subject_name}</span>
                    <span className={cn("text-xs font-medium px-2.5 py-0.5 rounded-full border", color)}>{label}</span>
                  </div>
                  <div className="mt-2 space-y-1">
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div className={cn("h-full rounded-full transition-all duration-700", barColor)}
                        style={{ width: `${Math.min(100, subject.completion_rate)}%` }} />
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>{Math.round(subject.completion_rate)}% of exercises completed</span>
                      <div className="flex gap-0.5">
                        {Array.from({ length: 3 }).map((_, j) => (
                          <Star key={j} className={cn("w-3 h-3", j < Math.round(subject.avg_stars) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/25")} />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="text-muted-foreground flex-shrink-0">
                  {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </div>
              </button>

              {isOpen && (
                <div className="px-5 pb-5 border-t border-border">
                  <div className="pt-4 space-y-4">
                    {/* Parent tip */}
                    <div className="bg-primary/5 border border-primary/15 rounded-lg p-3">
                      <p className="text-xs font-semibold text-primary mb-1">Parent note</p>
                      <p className="text-sm text-foreground">{tip}</p>
                    </div>

                    {/* Stats in plain language */}
                    <div className="grid grid-cols-3 gap-3 text-center text-sm">
                      <div className="bg-muted/50 rounded-lg p-3">
                        <p className="text-xl font-bold text-foreground">{subject.completed_attempts}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">exercises done</p>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-3">
                        <p className="text-xl font-bold text-foreground">{subject.total_attempts - subject.completed_attempts}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">not yet done</p>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-3">
                        <p className="text-xl font-bold text-foreground">{subject.avg_stars.toFixed(1)}/3</p>
                        <p className="text-xs text-muted-foreground mt-0.5">avg. stars</p>
                      </div>
                    </div>

                    {/* Strengths */}
                    {subject.strengths && !subject.strengths.toLowerCase().includes("no strength") && (
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground mb-1.5">What Chayma does well</p>
                        <div className="flex flex-wrap gap-1.5">
                          {subject.strengths.split(",").filter(Boolean).map(s => (
                            <span key={s.trim()} className="text-xs px-2 py-0.5 bg-green-50 text-green-700 border border-green-200 rounded-full">
                              {s.trim().replace(/_/g, " ")}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Difficulties */}
                    {subject.difficulties && !subject.difficulties.toLowerCase().includes("none") && (
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground mb-1.5">Areas to work on</p>
                        <div className="flex flex-wrap gap-1.5">
                          {subject.difficulties.split(",").filter(Boolean).map(d => (
                            <span key={d.trim()} className="text-xs px-2 py-0.5 bg-yellow-50 text-yellow-700 border border-yellow-200 rounded-full">
                              {d.trim().replace(/_/g, " ")}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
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
