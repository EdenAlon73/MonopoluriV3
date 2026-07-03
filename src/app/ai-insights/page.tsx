"use client";

import React, { useEffect, useRef, useState } from "react";
import { RefreshCw, Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { useUser } from "@/contexts/UserContext";
import { useTransactions } from "@/hooks/useTransactions";
import { useGoals } from "@/hooks/useGoals";
import { buildFinancialContext } from "@/lib/aiContext";

const OPENROUTER_ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
const OPENROUTER_MODEL = "liquid/lfm-2.5-1.2b-thinking:free";
const API_KEY = process.env.NEXT_PUBLIC_OPENROUTER_API_KEY;

const GREETING = "Hi! I'm your financial assistant. Ask me anything about your spending, income, or goals.";

const SUGGESTIONS = [
    "What did we spend most on this month?",
    "How are our goals tracking?",
    "Compare this month to last month",
];

type ChatMessage = { role: "user" | "assistant"; content: string };

type OpenRouterResponse = {
    choices?: Array<{ message?: { content?: string } }>;
};

export default function AIInsightsPage() {
    const { currentUser, login } = useUser();
    const { transactions, loading: transactionsLoading } = useTransactions();
    const { goals, loading: goalsLoading } = useGoals();

    const [messages, setMessages] = useState<ChatMessage[]>([{ role: "assistant", content: GREETING }]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const dataLoading = transactionsLoading || goalsLoading;
    const canSend = Boolean(currentUser) && !loading && !dataLoading && Boolean(API_KEY);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }, [messages, loading, error]);

    const requestCompletion = async (history: ChatMessage[]) => {
        setLoading(true);
        setError(null);
        try {
            const response = await fetch(OPENROUTER_ENDPOINT, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${API_KEY}`,
                    "Content-Type": "application/json",
                    "HTTP-Referer": window.location.origin,
                    "X-Title": "Monopoluri",
                },
                body: JSON.stringify({
                    model: OPENROUTER_MODEL,
                    messages: [
                        { role: "system", content: buildFinancialContext(transactions, goals) },
                        ...history,
                    ],
                }),
            });

            if (!response.ok) {
                throw new Error(`The AI service returned an error (${response.status}).`);
            }

            const data: OpenRouterResponse = await response.json();
            const content = data.choices?.[0]?.message?.content;
            if (!content) {
                throw new Error("The AI service returned an empty response.");
            }

            setMessages([...history, { role: "assistant", content }]);
        } catch (err) {
            console.error("AI error:", err);
            setError(err instanceof Error ? err.message : "Something went wrong.");
        } finally {
            setLoading(false);
        }
    };

    const sendMessage = (text: string) => {
        const trimmed = text.trim();
        if (!trimmed || !canSend) return;
        const history: ChatMessage[] = [...messages, { role: "user", content: trimmed }];
        setMessages(history);
        setInput("");
        void requestCompletion(history);
    };

    const retry = () => {
        if (loading) return;
        void requestCompletion(messages);
    };

    const showSuggestions = messages.length === 1 && !loading && canSend;

    return (
        <div className="flex flex-col h-[calc(100dvh-13rem)] sm:h-[calc(100dvh-11rem)]">
            <h2 className="text-2xl sm:text-3xl font-bold text-ink mb-6">AI Insights</h2>

            <Card className="flex-1 flex flex-col overflow-hidden">
                <div className="flex-1 overflow-auto p-4 space-y-4">
                    {messages.map((message, index) => (
                        <div key={index} className={`flex items-end gap-2 ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                            {message.role === "assistant" && (
                                <div className="flex-shrink-0 w-7 h-7 rounded-full bg-brand-50 text-brand-500 flex items-center justify-center" aria-hidden="true">
                                    <Sparkles size={14} />
                                </div>
                            )}
                            <div
                                className={`max-w-[80%] px-3.5 py-2.5 text-sm whitespace-pre-wrap ${message.role === "user"
                                    ? "bg-brand-500 text-white rounded-2xl rounded-br-md"
                                    : "bg-surface-inset text-ink rounded-2xl rounded-bl-md"
                                    }`}
                            >
                                {message.content}
                            </div>
                        </div>
                    ))}

                    {loading && (
                        <div className="flex items-end gap-2 justify-start" role="status" aria-label="Assistant is thinking">
                            <div className="flex-shrink-0 w-7 h-7 rounded-full bg-brand-50 text-brand-500 flex items-center justify-center" aria-hidden="true">
                                <Sparkles size={14} />
                            </div>
                            <div className="bg-surface-inset rounded-2xl rounded-bl-md px-4 py-3 flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-ink-muted animate-bounce" />
                                <span className="w-1.5 h-1.5 rounded-full bg-ink-muted animate-bounce [animation-delay:150ms]" />
                                <span className="w-1.5 h-1.5 rounded-full bg-ink-muted animate-bounce [animation-delay:300ms]" />
                            </div>
                        </div>
                    )}

                    {error && !loading && (
                        <div className="flex justify-start">
                            <div className="max-w-[80%] rounded-xl border border-danger-500/30 bg-danger-50 px-3.5 py-2.5 text-sm text-danger-700 space-y-2">
                                <p>{error}</p>
                                <Button variant="ghost" size="sm" onClick={retry} className="text-danger-700 hover:bg-danger-100 -ml-2">
                                    <RefreshCw size={14} className="mr-1.5" />
                                    Retry
                                </Button>
                            </div>
                        </div>
                    )}

                    {showSuggestions && (
                        <div className="flex flex-wrap gap-2 pt-1">
                            {SUGGESTIONS.map((suggestion) => (
                                <button
                                    key={suggestion}
                                    type="button"
                                    onClick={() => sendMessage(suggestion)}
                                    className="rounded-full border border-brand-500/30 bg-brand-50/60 px-3 py-1.5 text-xs font-medium text-brand-600 hover:bg-brand-50 transition-colors"
                                >
                                    {suggestion}
                                </button>
                            ))}
                        </div>
                    )}

                    <div ref={messagesEndRef} />
                </div>

                {!API_KEY && (
                    <div className="px-4 py-2 border-t bg-amber-50 text-xs text-amber-800">
                        The AI service isn&apos;t configured — add NEXT_PUBLIC_OPENROUTER_API_KEY to the environment.
                    </div>
                )}

                {!currentUser && (
                    <div className="px-4 py-3 border-t border-border bg-surface-subtle flex items-center justify-between gap-3">
                        <p className="text-sm text-ink-secondary">Sign in to ask about your finances.</p>
                        <Button size="sm" onClick={login}>Sign In</Button>
                    </div>
                )}

                <div className="p-4 border-t flex gap-2">
                    <Input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && sendMessage(input)}
                        placeholder={dataLoading ? "Loading your data…" : "Ask about your finances…"}
                        disabled={!canSend}
                        aria-label="Message the financial assistant"
                    />
                    <Button
                        onClick={() => sendMessage(input)}
                        disabled={!canSend || !input.trim()}
                        aria-label="Send message"
                        className="px-3"
                    >
                        <Send size={18} />
                    </Button>
                </div>
            </Card>
        </div>
    );
}
