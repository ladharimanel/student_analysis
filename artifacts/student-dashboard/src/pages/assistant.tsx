import { useAiChat } from "@workspace/api-client-react";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";
import { Send, Bot, User, MessageCircle } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";

interface Message {
  role: "user" | "assistant";
  content: string;
  chart?: {
    type: "bar" | "line" | "pie" | "radar";
    title: string;
    data: Array<{ label: string; value: number; secondary: number | null }>;
    x_label: string | null;
    y_label: string | null;
  } | null;
}

const COLORS = ["hsl(172,66%,25%)", "hsl(35,92%,55%)", "hsl(200,40%,40%)", "hsl(330,60%,50%)", "hsl(280,50%,40%)"];

const SUGGESTED_PROMPTS = [
  { text: "Is Chayma doing well overall?", tag: "Overview" },
  { text: "Which subjects does Chayma struggle with most?", tag: "Subjects" },
  { text: "How much does Chayma study each day?", tag: "Habits" },
  { text: "Is Chayma improving or falling behind?", tag: "Trends" },
  { text: "What can I do at home to help Chayma?", tag: "Tips" },
  { text: "Show me a chart of subject performance", tag: "Chart" },
];

function ChartRenderer({ chart }: { chart: NonNullable<Message["chart"]> }) {
  const chartData = chart.data.map(d => ({ name: d.label, value: d.value, secondary: d.secondary }));
  return (
    <div className="mt-3 bg-background border border-border rounded-xl p-4">
      <p className="text-sm font-semibold text-foreground mb-3">{chart.title}</p>
      <ResponsiveContainer width="100%" height={200}>
        {chart.type === "bar" ? (
          <BarChart data={chartData} margin={{ left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
            <Bar dataKey="value" radius={[4, 4, 0, 0]}>
              {chartData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
            </Bar>
          </BarChart>
        ) : chart.type === "line" ? (
          <LineChart data={chartData} margin={{ left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
            <Line type="monotone" dataKey="value" stroke="hsl(172,66%,25%)" strokeWidth={2} dot={{ r: 3 }} />
          </LineChart>
        ) : chart.type === "pie" ? (
          <PieChart>
            <Pie data={chartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={72} paddingAngle={3}>
              {chartData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
            </Pie>
            <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
          </PieChart>
        ) : (
          <RadarChart data={chartData}>
            <PolarGrid stroke="hsl(var(--border))" />
            <PolarAngleAxis dataKey="name" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
            <Radar dataKey="value" stroke="hsl(172,66%,25%)" fill="hsl(172,66%,25%)" fillOpacity={0.3} strokeWidth={2} />
            <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
          </RadarChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex gap-1.5 px-3 py-2.5 items-center">
      {[0, 1, 2].map(i => (
        <div key={i} className="w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce"
          style={{ animationDelay: `${i * 0.15}s` }} />
      ))}
    </div>
  );
}

export default function Assistant() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const mutation = useAiChat();
  const isEmpty = messages.length === 0;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, mutation.isPending]);

  const sendMessage = (text: string) => {
    if (!text.trim() || mutation.isPending) return;
    const userMsg: Message = { role: "user", content: text.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");

    mutation.mutate(
      { data: { message: text.trim(), history: newMessages.slice(0, -1).map(m => ({ role: m.role, content: m.content })) } },
      {
        onSuccess: (reply) => setMessages(prev => [...prev, { role: "assistant", content: reply.message, chart: reply.chart }]),
        onError: () => setMessages(prev => [...prev, { role: "assistant", content: "I had trouble answering that. Please try again.", chart: null }]),
      }
    );
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-4 border-b border-border bg-card flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <Bot className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="font-semibold text-foreground">Parent Assistant</h1>
            <p className="text-xs text-muted-foreground">Ask anything about Chayma's learning — plain answers, no jargon</p>
          </div>
          <div className="ml-auto hidden sm:flex items-center gap-1.5 text-xs text-green-600 bg-green-50 px-2.5 py-1 rounded-full border border-green-200">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
            AI Powered
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">
        {isEmpty && (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-6 py-8">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
              <MessageCircle className="w-8 h-8 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">How can I help you understand Chayma's progress?</h2>
              <p className="text-sm text-muted-foreground mt-1.5 max-w-md">
                Ask me anything — I'll give you clear, simple answers based on Chayma's real learning data.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-xl">
              {SUGGESTED_PROMPTS.map(({ text, tag }) => (
                <button
                  key={text}
                  className="text-left px-4 py-3 rounded-xl border border-border bg-card hover:bg-muted hover:border-primary/30 transition-all duration-150 group"
                  onClick={() => sendMessage(text)}
                >
                  <span className="text-xs font-medium text-primary group-hover:text-primary mb-1 block">{tag}</span>
                  <span className="text-sm text-foreground">{text}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={cn("flex gap-3", msg.role === "user" ? "flex-row-reverse" : "flex-row")}>
            <div className={cn("w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5",
              msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            )}>
              {msg.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>
            <div className={cn("max-w-[80%]", msg.role === "user" ? "items-end" : "items-start", "flex flex-col gap-1")}>
              <div className={cn("px-4 py-3 rounded-2xl text-sm leading-relaxed",
                msg.role === "user"
                  ? "bg-primary text-primary-foreground rounded-tr-sm"
                  : "bg-card border border-card-border text-foreground rounded-tl-sm"
              )}>
                {msg.content}
              </div>
              {msg.chart && <ChartRenderer chart={msg.chart} />}
            </div>
          </div>
        ))}

        {mutation.isPending && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
              <Bot className="w-4 h-4 text-muted-foreground" />
            </div>
            <div className="bg-card border border-card-border rounded-2xl rounded-tl-sm">
              <TypingIndicator />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-6 py-4 border-t border-border bg-card flex-shrink-0">
        <form onSubmit={e => { e.preventDefault(); sendMessage(input); }} className="flex gap-3">
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Ask about Chayma's progress..."
            className="flex-1 px-4 py-3 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-all"
            disabled={mutation.isPending}
          />
          <button
            type="submit"
            disabled={!input.trim() || mutation.isPending}
            className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
        {!isEmpty && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {SUGGESTED_PROMPTS.slice(0, 3).map(({ text }) => (
              <button
                key={text}
                onClick={() => sendMessage(text)}
                disabled={mutation.isPending}
                className="text-xs px-2.5 py-1 rounded-lg border border-border text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-40"
              >
                {text.length > 40 ? text.slice(0, 39) + "…" : text}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
