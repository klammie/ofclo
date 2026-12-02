// app/api/agency/messages/ai/route.ts
import { NextRequest, NextResponse } from "next/server";
import { assertRole } from "@/lib/auth/guard";
import { checkAiRateLimits } from "@/lib/rate-limit";
import { getConversationHistory, getAiSettings, recordPpvOffer } from "@/lib/queries/ai";
import { db } from "@/db";
import { creators } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getManagedCreatorByUserId } from "@/lib/auth/agency";

const MODEL = "openai/gpt-oss-120b";
const MAX_TOKENS = 300; // Keep responses short to save tokens

export async function POST(req: NextRequest) {
  const { session, error } = await assertRole(req, "agency");
  if (error) return error;

  try {
    const { creatorUserId, subscriberUserId, subscriberName } = await req.json();

    if (!creatorUserId || !subscriberUserId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    const managed = await getManagedCreatorByUserId(session.user.id, creatorUserId);
    if (!managed) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Check rate limits
    const rateCheck = await checkAiRateLimits();
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: rateCheck.reason, rateLimited: true },
        { status: 429 }
      );
    }

    // Get AI settings
    const settings = await getAiSettings(creatorUserId);
    if (settings.mode !== "auto") {
      return NextResponse.json({ error: "AI mode is disabled" }, { status: 400 });
    }

    // Get conversation history
    const history = await getConversationHistory(creatorUserId, subscriberUserId, 15);

    if (history.length === 0) {
      return NextResponse.json({ error: "No conversation history" }, { status: 400 });
    }

    // Get creator info for PPV pricing
    const [creator] = await db
      .select()
      .from(creators)
      .where(eq(creators.userId, creatorUserId))
      .limit(1);

    const ppvPrice = creator?.vipPrice || 9.99;

    // Build messages for OpenAI
    const aiMessages = history
      .reverse() // Oldest first
      .map((msg) => ({
        role: msg.fromUserId === creatorUserId ? "assistant" : "user",
        content: msg.content || "[Media message]",
      }));

    const lastMessage = aiMessages[aiMessages.length - 1];
    if (lastMessage.role !== "user") {
      return NextResponse.json({ error: "Last message must be from subscriber" }, { status: 400 });
    }

    // System prompt with PPV upsell logic
    const systemPrompt = `You are a creator chatting with a subscriber. Your goal is to be engaging and naturally upsell PPV content when appropriate.

RULES:
1. Be warm, casual, and human-like
2. Keep responses short (1-2 sentences)
3. Only offer PPV if:
   - Subscriber shows interest (asks about content, seems engaged)
   - At least 5 messages in conversation
   - Not offered PPV in last 10 messages
4. When offering PPV, respond with JSON: {"type": "ppv", "message": "your message", "price": ${ppvPrice}}
5. Otherwise respond with JSON: {"type": "text", "message": "your message"}

PPV OFFER EXAMPLES:
- "I just filmed something special 😉 Want to see it? It's $${ppvPrice}"
- "I have an exclusive video you'll love... $${ppvPrice} to unlock 🔥"

DO NOT offer PPV if:
- Subscriber asks a question
- Conversation just started
- They seem uninterested

Respond ONLY with valid JSON.`;

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          ...aiMessages,
        ],
        temperature: 0.8,
        max_tokens: MAX_TOKENS,
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) {
      const details = await response.text();
      console.error("[AI] Groq error:", details);
      return NextResponse.json({ error: "AI provider error" }, { status: 502 });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      return NextResponse.json({ error: "Empty AI response" }, { status: 502 });
    }

    // Parse JSON response
    let aiResponse;
    try {
      aiResponse = JSON.parse(content);
    } catch {
      // Fallback if JSON parsing fails
      aiResponse = { type: "text", message: content };
    }

    // Record PPV offer if made
    if (aiResponse.type === "ppv") {
      await recordPpvOffer(creatorUserId);
    }

    return NextResponse.json({
      type: aiResponse.type,
      message: aiResponse.message,
      price: aiResponse.type === "ppv" ? ppvPrice : null,
    });
  } catch (err) {
    console.error("[AI] Error:", err);
    return NextResponse.json({ error: "Failed to generate AI response" }, { status: 500 });
  }
}