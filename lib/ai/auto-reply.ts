import { and, desc, eq, gt, sql } from "drizzle-orm";
import { db } from "@/db";
import { aiSettings, conversations, creators, messages } from "@/db/schema";
import { getConversationHistory, recordPpvOffer } from "@/lib/queries/ai";
import { checkAiRateLimits } from "@/lib/rate-limit";
import { safeJsonParse } from "@/lib/utils/safe-json";

const MODEL = "openai/gpt-oss-120b";
const MAX_TOKENS = 300;

export async function replyToIncomingMessage(messageId: string) {
  const [incoming] = await db
    .select()
    .from(messages)
    .where(eq(messages.id, messageId))
    .limit(1);

  if (!incoming) return;

  const creatorUserId = incoming.toUserId;
  const subscriberUserId = incoming.fromUserId;
  const [settings] = await db
    .select({ mode: aiSettings.mode })
    .from(aiSettings)
    .where(eq(aiSettings.creatorUserId, creatorUserId))
    .limit(1);

  if (settings?.mode !== "auto") {
    console.info(`[AI Auto-Reply] Skipped incoming message ${messageId}: AI mode is ${settings?.mode ?? "not configured"}`);
    return;
  }

  console.info(`[AI Auto-Reply] Processing incoming message ${messageId}`);

  const [existingReply] = await db
    .select({ id: messages.id })
    .from(messages)
    .where(
      and(
        eq(messages.fromUserId, creatorUserId),
        eq(messages.toUserId, subscriberUserId),
        gt(messages.createdAt, incoming.createdAt),
      ),
    )
    .limit(1);

  if (existingReply) return;

  const history = await getConversationHistory(creatorUserId, subscriberUserId, 15);
  const aiMessages = history.reverse().map((message) => ({
    role: message.fromUserId === creatorUserId ? "assistant" : "user",
    content: message.content || "[Media message]",
  }));

  if (aiMessages.length === 0 || aiMessages[aiMessages.length - 1].role !== "user") return;

  const rateCheck = await checkAiRateLimits();
  if (!rateCheck.allowed) {
    console.warn("[AI Auto-Reply] Rate limit reached:", rateCheck.reason);
    return;
  }

  const [creator] = await db
    .select({ vipPrice: creators.vipPrice })
    .from(creators)
    .where(eq(creators.userId, creatorUserId))
    .limit(1);
  const ppvPrice = Number(creator?.vipPrice) || 9.99;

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
      messages: [{ role: "system", content: systemPrompt }, ...aiMessages],
      temperature: 0.8,
      max_tokens: MAX_TOKENS,
      response_format: { type: "json_object" },
    }),
  });

  if (!response.ok) {
    throw new Error(`Groq request failed (${response.status}): ${await response.text()}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("Groq returned an empty AI response");
  }

  let aiResponse: { type: string; message: string };
  try {
    const parsed: unknown = JSON.parse(content);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("message" in parsed) ||
      typeof parsed.message !== "string" ||
      !parsed.message.trim()
    ) {
      throw new Error("Groq returned an invalid response shape");
    }
    aiResponse = {
      type: "type" in parsed && parsed.type === "ppv" ? "ppv" : "text",
      message: parsed.message.trim(),
    };
  } catch (error) {
    if (error instanceof SyntaxError) {
      aiResponse = { type: "text", message: content.trim() };
    } else {
      throw error;
    }
  }

  const [latestSettings] = await db
    .select({ mode: aiSettings.mode })
    .from(aiSettings)
    .where(eq(aiSettings.creatorUserId, creatorUserId))
    .limit(1);
  if (latestSettings?.mode !== "auto") return;

  const [latestIncoming] = await db
    .select({ id: messages.id })
    .from(messages)
    .where(
      and(
        eq(messages.fromUserId, subscriberUserId),
        eq(messages.toUserId, creatorUserId),
      ),
    )
    .orderBy(desc(messages.createdAt))
    .limit(1);
  if (latestIncoming?.id !== incoming.id) return;

  const [replySinceIncoming] = await db
    .select({ id: messages.id })
    .from(messages)
    .where(
      and(
        eq(messages.fromUserId, creatorUserId),
        eq(messages.toUserId, subscriberUserId),
        gt(messages.createdAt, incoming.createdAt),
      ),
    )
    .limit(1);
  if (replySinceIncoming) return;

  const [reply] = await db
    .insert(messages)
    .values({
      fromUserId: creatorUserId,
      toUserId: subscriberUserId,
      content: aiResponse.message,
      isPpv: aiResponse.type === "ppv",
      ppvPrice: aiResponse.type === "ppv" ? ppvPrice.toString() : null,
      isRead: false,
      createdAt: new Date(),
    })
    .returning();

  if (aiResponse.type === "ppv") {
    await recordPpvOffer(creatorUserId);
  }

  const [participant1Id, participant2Id] = [creatorUserId, subscriberUserId].sort();
  const isParticipant1Sender = creatorUserId === participant1Id;
  const replyAt = reply.createdAt;
  await db.insert(conversations).values({
    participant1Id,
    participant2Id,
    lastMessageId: reply.id,
    lastMessageContent: aiResponse.message,
    lastMessageAt: replyAt,
    lastMessageSenderId: creatorUserId,
    unreadCountUser1: isParticipant1Sender ? 0 : 1,
    unreadCountUser2: isParticipant1Sender ? 1 : 0,
    createdAt: replyAt,
    updatedAt: replyAt,
  }).onConflictDoUpdate({
    target: [conversations.participant1Id, conversations.participant2Id],
    set: {
      lastMessageId: reply.id,
      lastMessageContent: aiResponse.message,
      lastMessageAt: replyAt,
      lastMessageSenderId: creatorUserId,
      unreadCountUser1: isParticipant1Sender
        ? conversations.unreadCountUser1
        : sql`${conversations.unreadCountUser1} + 1`,
      unreadCountUser2: isParticipant1Sender
        ? sql`${conversations.unreadCountUser2} + 1`
        : conversations.unreadCountUser2,
      updatedAt: replyAt,
    },
  });

  console.info(`[AI Auto-Reply] Replied to ${subscriberUserId} from ${creatorUserId}`);
}
