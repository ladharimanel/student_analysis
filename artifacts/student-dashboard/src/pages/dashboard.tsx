import {
  useGetStudentProfile,
  useGetStudentScores,
  useGetWeeklyEngagement,
  useGetStudyTimeDistribution,
} from "@workspace/api-client-react";
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell
} from "recharts";
import { CheckCircle, AlertCircle, Clock, BookOpen, TrendingDown, TrendingUp, Minus, Star, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "wouter";

function Skeleton({ className }: { className?: string }) {
  return <div className={cn("bg-muted animate-pulse rounded-md", className)} />;
}

function StatusBadge({ status }: { status: "good" | "warning" | "concern" }) {
  const config = {
    good: { label: "On Track", color: "bg-green-100 text-green-700 border-green-200", icon: CheckCircle },
    warning: { label: "Needs Attention", color: "bg-yellow-100 text-yellow-700 border-yellow-200", icon: AlertCircle },
    concern: { label: "Requires Support", color: "bg-red-100 text-red-700 border-red-200", icon: AlertCircle },
  };
  const { label, color, icon: Icon } = config[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm font-medium px-3 py-1 rounded-full border", color)}>
      <Icon className="w-4 h-4" />
      {label}
    </span>
  );
}

function MetricCard({
  label, value, description, color, icon: Icon
}: { label: string; value: string | number; description: string; color: string; icon: any }) {
  return (
    <div className="bg-card border border-card-border rounded-xl p-5">
      <div className="flex items-start gap-3">
        <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0", color)}>
          <Icon className="w-4.5 h-4.5" />
        </div>
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{label}</p>
          <p className="text-2xl font-bold text-foreground mt-0.5">{value}</p>
          <p className="text-xs text-muted-foreground mt-1 leading-snug">{description}</p>
        </div>
      </div>
    </div>
  );
}

const SUBJECT_COLORS = [
  "hsl(172,66%,25%)", "hsl(35,92%,55%)", "hsl(200,40%,40%)",
  "hsl(330,60%,50%)", "hsl(280,50%,40%)", "hsl(140,50%,35%)", "hsl(15,80%,45%)"
];

export default function Dashboard() {
  const { data: profile, isLoading: profileLoading } = useGetStudentProfile();
  const { data: scores, isLoading: scoresLoading } = useGetStudentScores();
  const { data: weekly, isLoading: weeklyLoading } = useGetWeeklyEngagement();
  const { data: studyTime } = useGetStudyTimeDistribution();

  if (profileLoading) {
    return (
      <div className="p-6 space-y-5">
        <Skeleton className="h-40 rounded-2xl" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (!profile) return null;

  const overallStatus: "good" | "warning" | "concern" =
    profile.completion_rate >= 70 && profile.average_stars >= 2 ? "good" :
      profile.completion_rate >= 40 || profile.average_stars >= 1.2 ? "warning" : "concern";

  const studyHoursPerDay = Math.round(profile.daily_study_time);
  const workCompleted = profile.completion_rate;
  const engagementPct = profile.average_focus_score;
  const sessionsTotal = profile.total_exercises;

  const recentWeeks = (weekly ?? []).slice(-6);
  const trend = recentWeeks.length >= 2
    ? recentWeeks[recentWeeks.length - 1].completed_count - recentWeeks[0].completed_count
    : 0;

  const weeklyData = recentWeeks.map(w => ({
    week: w.week.split("-").slice(1).join("/"),
    completed: w.completed_count,
    stars: parseFloat(w.avg_stars.toFixed(1)),
  }));

  const subjectData = (scores ?? []).map((s, i) => ({
    name: s.subject_name.length > 14 ? s.subject_name.slice(0, 13) + "…" : s.subject_name,
    completion: Math.round(s.completion_rate),
    fill: SUBJECT_COLORS[i % SUBJECT_COLORS.length],
    status: s.completion_rate >= 70 ? "good" : s.completion_rate >= 40 ? "warning" : "concern" as const,
  }));

  const preferredTime = profile.preferred_study_time || "—";
  const studyPeriod = studyTime
    ? Object.entries({ Morning: studyTime.morning, Afternoon: studyTime.afternoon, Night: studyTime.night })
      .sort((a, b) => b[1] - a[1])[0][0]
    : preferredTime;

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">

      {/* Parent-friendly hero */}
      <div className="bg-gradient-to-br from-primary to-primary/80 rounded-2xl p-6 text-primary-foreground">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
          <div className="w-14 h-14 rounded-full bg-primary-foreground/20 flex items-center justify-center text-xl font-bold flex-shrink-0">
            {profile.name.charAt(0)}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl font-bold">{profile.name}</h1>
              <StatusBadge status={overallStatus} />
            </div>
            <p className="text-primary-foreground/75 text-sm mt-1">Overall learning summary</p>

            <div className="mt-4 grid sm:grid-cols-3 gap-3 text-sm">
              <div className="bg-primary-foreground/10 rounded-xl p-3">
                <p className="text-primary-foreground/60 text-xs mb-1">Work completed</p>
                <p className="text-2xl font-bold">{workCompleted}%</p>
                <p className="text-primary-foreground/60 text-xs mt-0.5">of all exercises</p>
              </div>
              <div className="bg-primary-foreground/10 rounded-xl p-3">
                <p className="text-primary-foreground/60 text-xs mb-1">Study time per day</p>
                <p className="text-2xl font-bold">{studyHoursPerDay}m</p>
                <p className="text-primary-foreground/60 text-xs mt-0.5">usually {studyPeriod.toLowerCase()}</p>
              </div>
              <div className="bg-primary-foreground/10 rounded-xl p-3">
                <p className="text-primary-foreground/60 text-xs mb-1">Weekly trend</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  {trend > 0 ? <TrendingUp className="w-5 h-5 text-green-300" /> :
                    trend < 0 ? <TrendingDown className="w-5 h-5 text-red-300" /> :
                      <Minus className="w-5 h-5 text-yellow-300" />}
                  <p className="text-lg font-bold">
                    {trend > 0 ? "Improving" : trend < 0 ? "Declining" : "Stable"}
                  </p>
                </div>
                <p className="text-primary-foreground/60 text-xs mt-0.5">last 6 weeks</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Subject status — traffic light */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-foreground">Subject Status</h2>
          <Link href="/subjects" className="text-xs text-primary hover:underline flex items-center gap-1">
            See details <ChevronRight className="w-3 h-3" />
          </Link>
        </div>
        {scoresLoading ? <Skeleton className="h-20 rounded-xl" /> : (
          <div className="grid sm:grid-cols-2 gap-3">
            {(scores ?? []).map((s, i) => {
              const status: "good" | "warning" | "concern" =
                s.completion_rate >= 70 ? "good" : s.completion_rate >= 40 ? "warning" : "concern";
              const statusConfig = {
                good: { label: "Going well", dot: "bg-green-500", bar: "bg-green-500" },
                warning: { label: "Needs practice", dot: "bg-yellow-400", bar: "bg-yellow-400" },
                concern: { label: "Needs support", dot: "bg-red-500", bar: "bg-red-500" },
              };
              const { label, dot, bar } = statusConfig[status];
              return (
                <div key={s.subject_id} className="bg-card border border-card-border rounded-xl p-4 flex items-center gap-4">
                  <div className={cn("w-3 h-3 rounded-full flex-shrink-0 mt-0.5", dot)} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-sm text-foreground truncate" lang="ar">{s.subject_name}</span>
                      <span className="text-xs text-muted-foreground flex-shrink-0">{label}</span>
                    </div>
                    <div className="h-1.5 bg-muted rounded-full overflow-hidden mt-1.5">
                      <div className={cn("h-full rounded-full transition-all duration-700", bar)}
                        style={{ width: `${Math.min(100, s.completion_rate)}%` }} />
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-xs text-muted-foreground">{Math.round(s.completion_rate)}% completed</span>
                      <div className="flex gap-0.5">
                        {Array.from({ length: 3 }).map((_, j) => (
                          <Star key={j} className={cn("w-3 h-3", j < Math.round(s.avg_stars) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/25")} />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Weekly practice chart */}
      <div className="bg-card border border-card-border rounded-xl p-5">
        <div className="mb-1">
          <h3 className="font-semibold text-foreground">Practice Sessions This Month</h3>
          <p className="text-xs text-muted-foreground mt-0.5">How many exercises Chayma completed each week</p>
        </div>
        {weeklyLoading ? <Skeleton className="h-48 mt-4" /> : (
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={weeklyData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis dataKey="week" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                formatter={(v: number) => [`${v} exercises`, "Completed"]}
              />
              <Bar dataKey="completed" radius={[6, 6, 0, 0]} name="Completed">
                {weeklyData.map((_, i) => (
                  <Cell key={i} fill={i === weeklyData.length - 1 ? "hsl(172,66%,25%)" : "hsl(172,66%,35%)"} opacity={i === weeklyData.length - 1 ? 1 : 0.65} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* What parents should know */}
      <div className="bg-card border border-card-border rounded-xl p-5 space-y-4">
        <h3 className="font-semibold text-foreground">What to Know as a Parent</h3>
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <Clock className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-foreground">Study habits</p>
              <p className="text-sm text-muted-foreground">
                Chayma typically studies in the <strong>{studyPeriod.toLowerCase()}</strong> and prefers <strong>{profile.preferred_study_day.trim()}</strong>.
                Average daily study time is <strong>{studyHoursPerDay} minutes</strong>.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <BookOpen className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-foreground">Engagement</p>
              <p className="text-sm text-muted-foreground">
                Chayma has completed <strong>{sessionsTotal} practice sessions</strong> in total with an engagement level of <strong>{engagementPct}%</strong>.
                {engagementPct < 50 ? " Encouraging more focus during study sessions could help." : " Maintaining this level of engagement is great."}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            {overallStatus === "good"
              ? <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
              : <AlertCircle className="w-4 h-4 text-yellow-600 mt-0.5 flex-shrink-0" />}
            <div>
              <p className="text-sm font-medium text-foreground">Consistency</p>
              <p className="text-sm text-muted-foreground">
                {profile.general_consistency === "Consistent"
                  ? "Chayma shows a consistent study pattern, which is excellent for long-term learning."
                  : "Chayma's study pattern is irregular. A regular daily routine — even 20 minutes — would make a significant difference."}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* AI assistant CTA */}
      <Link href="/assistant" className="block bg-primary/5 border border-primary/20 rounded-xl p-5 hover:bg-primary/10 transition-colors group">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-semibold text-foreground">Have a question about Chayma's progress?</p>
            <p className="text-sm text-muted-foreground mt-0.5">Ask the AI assistant — get plain answers, no jargon</p>
          </div>
          <ChevronRight className="w-5 h-5 text-primary group-hover:translate-x-0.5 transition-transform" />
        </div>
      </Link>
    </div>
  );
}
