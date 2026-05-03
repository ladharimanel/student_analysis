import { useAiChat } from "@workspace/api-client-react";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";
import { Send, Bot, User, Sparkles } from "lucide-react";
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
  "What are Chayma's strongest and weakest subjects?",
  "Generate a chart of completion rates by subject",
  "Predict Chayma's progress for the next semester",
  "Show weekly exercise activity as a chart",
  "What time of day does Chayma study most?",
  "Give tips to improve performance in Mathematics",
];

function ChartRenderer({ chart }: { chart: NonNullable<Message["chart"]> }) {
  const chartData = chart.data.map(d => ({ name: d.label, value: d.value, secondary: d.secondary }));

  return (
    <div className="mt-3 bg-background border border-border rounded-lg p-4">
      <p className="text-sm font-semibold text-foreground mb-3">{chart.title}</p>
      <ResponsiveContainer width="100%" height={220}>
        {chart.type === "bar" ? (
          <BarChart data={chartData} margin={{ left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="name" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
            <YAxis tick={{ fontSize: 10 }} label={chart.y_label ? { value: chart.y_label, angle: -90, position: "insideLeft", fontSize: 10 } : undefined} />
            <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
            <Bar dataKey="value" radius={[4, 4, 0, 0]}>
              {chartData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
            </Bar>
            {chartData.some(d => d.secondary != null) && (
              <Bar dataKey="secondary" radius={[4, 4, 0, 0]} fill="hsl(var(--chart-2))" />
            )}
          </BarChart>
        ) : chart.type === "line" ? (
          <LineChart data={chartData} margin={{ left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="name" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
            <Line type="monotone" dataKey="value" stroke="hsl(var(--chart-1))" strokeWidth={2} dot={{ r: 3 }} />
            {chartData.some(d => d.secondary != null) && (
              <Line type="monotone" dataKey="secondary" stroke="hsl(var(--chart-2))" strokeWidth={2} dot={{ r: 3 }} />
            )}
          </LineChart>
        ) : chart.type === "pie" ? (
          <PieChart>
            <Pie data={chartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3}>
              {chartData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
            </Pie>
            <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
          </PieChart>
        ) : (
          <RadarChart data={chartData}>
            <PolarGrid stroke="hsl(var(--border))" />
            <PolarAngleAxis dataKey="name" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
            <Radar dataKey="value" stroke="hsl(var(--chart-1))" fill="hsl(var(--chart-1))" fillOpacity={0.3} strokeWidth={2} />
            <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
          </RadarChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1.5 px-3 py-2">
      {[0, 1, 2].map(i => (
        <div
          key={i}
          className="w-2 h-2 rounded-full bg-muted-foreground/50 animate-bounce"
          style={{ animationDelay: `${i * 0.15}s` }}
        />
      ))}
    </div>
  );
}

export default function Assistant() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const mutation = useAiChat();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, mutation.isPending]);

  const sendMessage = (text: string) => {
    if (!text.trim() || mutation.isPending) return;
    const userMessage: Message = { role: "user", content: text.trim() };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput("");

    mutation.mutate(
      {
        data: {
          message: text.trim(),
          history: newMessages.slice(0, -1).map(m => ({ role: m.role, content: m.content })),
        },
      },
      {
        onSuccess: (reply) => {
          setMessages(prev => [
            ...prev,
            { role: "assistant", content: reply.message, chart: reply.chart },
          ]);
        },
        onError: () => {
          setMessages(prev => [
            ...prev,
            { role: "assistant", content: "Sorry, I encountered an error. Please try again.", chart: null },
          ]);
        },
      }
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const isEmpty = messages.length === 0;

  return (
    <div className="flex flex-col h-full max-h-screen">
      {/* Header */}
      <div className="px-6 py-4 border-b border-border bg-card flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
            <Bot className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="font-semibold text-foreground">Analytics Assistant</h1>
            <p className="text-xs text-muted-foreground">Ask about Chayma's learning data</p>
          </div>
          <div className="ml-auto flex items-center gap-1.5 text-xs text-green-600 bg-green-50 px-2.5 py-1 rounded-full">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
            AI Powered
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4">
        {isEmpty && (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-6 py-12">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Sparkles className="w-8 h-8 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Ask anything about Chayma</h2>
              <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                I can analyze performance, generate charts, predict progress, and provide learning recommendations.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-xl">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  data-testid={`prompt-${prompt.slice(0, 20).replace(/\s/g, "-").toLowerCase()}`}
                  className="text-left text-sm px-4 py-3 rounded-xl border border-border bg-card hover:bg-muted hover:border-primary/30 transition-all duration-150 text-foreground"
                  onClick={() => sendMessage(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={cn("flex gap-3", msg.role === "user" ? "flex-row-reverse" : "flex-row")} data-testid={`message-${i}`}>
            <div className={cn("w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5",
              msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            )}>
              {msg.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>
            <div className={cn("max-w-[80%] space-y-1", msg.role === "user" ? "items-end" : "items-start", "flex flex-col")}>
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
        <form onSubmit={handleSubmit} className="flex gap-3 items-end">
          <div className="flex-1 relative">
            <input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask about performance, predictions, or request a chart..."
              className="w-full px-4 py-3 rounded-xl border border-input bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-all"
              disabled={mutation.isPending}
              data-testid="input-message"
            />
          </div>
          <button
            type="submit"
            disabled={!input.trim() || mutation.isPending}
            data-testid="button-send"
            className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-150 flex-shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
        {!isEmpty && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {SUGGESTED_PROMPTS.slice(0, 3).map(p => (
              <button
                key={p}
                onClick={() => sendMessage(p)}
                disabled={mutation.isPending}
                className="text-xs px-2.5 py-1 rounded-lg border border-border text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-40"
              >
                {p.length > 35 ? p.slice(0, 34) + "…" : p}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
