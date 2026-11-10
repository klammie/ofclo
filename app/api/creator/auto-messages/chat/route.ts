import { NextRequest, NextResponse } from "next/server";
import { assertRole } from "@/lib/auth/guard";

const MODEL = "qwen/qwen3-32b";
const MAX_CONTEXT_MESSAGES = 4;

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

function isChatMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== "object") return false;

  const message = value as Record<string, unknown>;
  return (
    (message.role === "user" || message.role === "assistant") &&
    typeof message.content === "string" &&
    message.content.trim().length > 0
  );
}

export async function POST(request: NextRequest) {
  const { error } = await assertRole(request, "creator");
  if (error) return error;

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GROQ_API_KEY is not configured on the server" },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const messages = Array.isArray(body?.messages)
      ? body.messages.filter(isChatMessage).map((message: ChatMessage) => ({
          role: message.role,
          content: message.content.trim(),
        }))
      : [];

    if (messages.length === 0 || messages[messages.length - 1].role !== "user") {
      return NextResponse.json(
        { error: "A user message is required" },
        { status: 400 }
      );
    }

    const context = messages.slice(-MAX_CONTEXT_MESSAGES);
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        messages: context,
        reasoning_effort: "none",
        temperature: 0.7,
        top_p: 0.8,
        top_k: 20,
        min_p: 0,
      }),
    });

    if (!response.ok) {
      const details = await response.text();
      console.error("[Creator Auto Message Chat] Groq error:", details);
      return NextResponse.json(
        { error: "The chatbot provider could not complete the response" },
        { status: 502 }
      );
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content;

    if (typeof reply !== "string" || !reply.trim()) {
      return NextResponse.json(
        { error: "The chatbot returned an empty response" },
        { status: 502 }
      );
    }

    return NextResponse.json({ reply: reply.trim(), model: MODEL });
  } catch (chatError) {
    console.error("[Creator Auto Message Chat] Error:", chatError);
    return NextResponse.json(
      { error: "Failed to generate a chatbot response" },
      { status: 500 }
    );
  }
}