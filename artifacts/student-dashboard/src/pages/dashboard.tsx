import { useGetStudentProfile, useGetStudentScores, useGetWeeklyEngagement, useGetStudyTimeDistribution } from "@workspace/api-client-react";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from "recharts";
import { Star, Clock, BookOpen, Target, TrendingDown, TrendingUp, Minus, Moon, Sun, Sunset } from "lucide-react";
import { cn } from "@/lib/utils";

const COLORS = ["hsl(172,66%,25%)", "hsl(35,92%,55%)", "hsl(200,40%,40%)", "hsl(330,60%,50%)", "hsl(280,50%,40%)"];

function KPICard({ label, value, sub, icon: Icon, color }: { label: string; value: string | number; sub?: string; icon: any; color: string }) {
  return (
    <div className="bg-card border border-card-border rounded-xl p-5 flex items-start gap-4 hover:shadow-md transition-shadow duration-200" data-testid={`kpi-${label.toLowerCase().replace(/\s/g, "-")}`}>
      <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0", color)}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-bold text-foreground leading-tight mt-0.5">{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

function StarRating({ value, max = 3 }: { value: number; max?: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: max }).map((_, i) => (
        <Star
          key={i}
          className={cn("w-4 h-4", i < Math.round(value) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30")}
        />
      ))}
      <span className="text-sm text-muted-foreground ml-1">{value.toFixed(1)}</span>
    </div>
  );
}

function Skeleton({ className }: { className?: string }) {
  return <div className={cn("bg-muted animate-pulse rounded-md", className)} />;
}

export default function Dashboard() {
  const { data: profile, isLoading: profileLoading } = useGetStudentProfile();
  const { data: scores, isLoading: scoresLoading } = useGetStudentScores();
  const { data: weekly, isLoading: weeklyLoading } = useGetWeeklyEngagement();
  const { data: studyTime, isLoading: studyTimeLoading } = useGetStudyTimeDistribution();

  if (profileLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-32 w-full rounded-xl" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!profile) return null;

  const studyTimeData = studyTime ? [
    { name: "Night", value: studyTime.night, icon: "moon" },
    { name: "Afternoon", value: studyTime.afternoon, icon: "sun" },
    { name: "Morning", value: studyTime.morning, icon: "sunrise" },
  ] : [];

  const studyDayData = studyTime ? [
    { name: "Weekdays", value: studyTime.weekday },
    { name: "Weekends", value: studyTime.weekend },
    { name: "Holidays", value: studyTime.holiday },
  ] : [];

  const weeklyData = (weekly ?? []).slice(-8).map(w => ({
    week: w.week.replace(/^\d{4}-/, ""),
    total: w.exercises_count,
    done: w.completed_count,
    stars: w.avg_stars,
  }));

  const subjectData = (scores ?? []).map(s => ({
    name: s.subject_name.length > 15 ? s.subject_name.slice(0, 14) + "…" : s.subject_name,
    fullName: s.subject_name,
    completion: Math.round(s.completion_rate),
    stars: s.avg_stars,
    mistakes: s.avg_mistakes,
  }));

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Student profile hero */}
      <div className="bg-gradient-to-br from-primary to-primary/80 rounded-2xl p-6 text-primary-foreground">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-primary-foreground/20 flex items-center justify-center text-2xl font-bold flex-shrink-0">
            {profile.name.charAt(0)}
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold">{profile.name}</h1>
            <p className="text-primary-foreground/70 text-sm mt-1">Student ID: {profile.user_id}</p>
            <div className="flex flex-wrap gap-2 mt-3">
              <span className={cn("text-xs px-2.5 py-1 rounded-full font-medium",
                profile.general_consistency === "Consistent" ? "bg-green-500/20 text-green-200" : "bg-yellow-500/20 text-yellow-200"
              )}>
                {profile.general_consistency}
              </span>
              <span className="text-xs px-2.5 py-1 rounded-full font-medium bg-primary-foreground/20">
                {profile.preferred_study_time}
              </span>
              <span className="text-xs px-2.5 py-1 rounded-full font-medium bg-primary-foreground/20">
                {profile.preferred_study_day.trim()}
              </span>
            </div>
          </div>
          <div className="hidden sm:block text-right">
            <StarRating value={profile.average_stars} />
            <p className="text-primary-foreground/60 text-xs mt-1">avg. stars</p>
          </div>
        </div>
        <div className="mt-4 p-4 bg-primary-foreground/10 rounded-xl text-sm text-primary-foreground/90 leading-relaxed" dir="rtl" lang="ar">
          {profile.general_analysis}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard label="Total Exercises" value={profile.total_exercises} sub="all time" icon={BookOpen} color="bg-primary/10 text-primary" />
        <KPICard label="Completion Rate" value={`${profile.completion_rate}%`} sub="exercises completed" icon={Target} color="bg-green-100 text-green-700" />
        <KPICard label="Focus Score" value={`${profile.average_focus_score}%`} sub="engagement metric" icon={Star} color="bg-yellow-100 text-yellow-700" />
        <KPICard label="Daily Study" value={`${profile.daily_study_time}m`} sub={`${profile.daily_exercise_time}m exercise`} icon={Clock} color="bg-blue-100 text-blue-700" />
      </div>

      {/* Analysis insights */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="bg-card border border-card-border rounded-xl p-4">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Stars Trend</p>
          <div className="flex items-start gap-2">
            <TrendingDown className="w-4 h-4 text-destructive mt-0.5 flex-shrink-0" />
            <p className="text-sm text-foreground" dir="rtl" lang="ar">{profile.stars_analysis}</p>
          </div>
        </div>
        <div className="bg-card border border-card-border rounded-xl p-4">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Weekly Engagement</p>
          <div className="flex items-start gap-2">
            <Minus className="w-4 h-4 text-yellow-500 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-foreground" dir="rtl" lang="ar">{profile.exercise_weekly_engagement}</p>
          </div>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Subject completion chart */}
        <div className="bg-card border border-card-border rounded-xl p-5">
          <h3 className="font-semibold text-foreground mb-4">Subject Performance</h3>
          {scoresLoading ? <Skeleton className="h-52" /> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={subjectData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                <Tooltip
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }}
                  formatter={(v: number, name: string) => [`${v}${name === "completion" ? "%" : ""}`, name === "completion" ? "Completion" : "Stars"]}
                />
                <Bar dataKey="completion" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} name="completion" />
                <Bar dataKey="stars" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} name="stars" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Weekly engagement */}
        <div className="bg-card border border-card-border rounded-xl p-5">
          <h3 className="font-semibold text-foreground mb-4">Weekly Activity</h3>
          {weeklyLoading ? <Skeleton className="h-52" /> : (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={weeklyData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="week" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="total" stroke="hsl(var(--chart-1))" strokeWidth={2} dot={{ r: 3 }} name="Total" />
                <Line type="monotone" dataKey="done" stroke="hsl(var(--chart-2))" strokeWidth={2} dot={{ r: 3 }} name="Completed" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Study time distribution */}
      <div className="grid sm:grid-cols-2 gap-6">
        <div className="bg-card border border-card-border rounded-xl p-5">
          <h3 className="font-semibold text-foreground mb-4">Study Time of Day</h3>
          {studyTimeLoading ? <Skeleton className="h-44" /> : (
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={studyTimeData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3}>
                  {studyTimeData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
        <div className="bg-card border border-card-border rounded-xl p-5">
          <h3 className="font-semibold text-foreground mb-4">Study Days Distribution</h3>
          {studyTimeLoading ? <Skeleton className="h-44" /> : (
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={studyDayData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3}>
                  {studyDayData.map((_, i) => <Cell key={i} fill={COLORS[(i + 2) % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
