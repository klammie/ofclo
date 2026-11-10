// app/api/cron/ai-auto-reply/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { messages, aiSettings, conversations } from "@/db/schema";
import { eq, and, desc, gte, sql } from "drizzle-orm";
import { getConversationHistory, recordPpvOffer } from "@/lib/queries/ai";
import { checkAiRateLimits } from "@/lib/rate-limit";
import { creators } from "@/db/schema";

const MODEL = "openai/gpt-oss-120b";
const MAX_TOKENS = 300;

export async function GET(req: NextRequest) {
  // Verify cron secret (for security)
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Get all creators with AI mode set to auto
    const autoAiCreators = await db
      .select()
      .from(aiSettings)
      .where(eq(aiSettings.mode, "auto"));

    let processedCount = 0;

    for (const creatorSetting of autoAiCreators) {
      const creatorUserId = creatorSetting.creatorUserId;

      // Find the most recent message from a subscriber that hasn't been replied to
      const recentMessages = await db
        .select()
        .from(messages)
        .where(
          and(
            eq(messages.toUserId, creatorUserId),
            sql`${messages.fromUserId} != ${creatorUserId}`,
            gte(messages.createdAt, new Date(Date.now() - 60 * 60 * 1000)),
          )
        )
        .orderBy(desc(messages.createdAt))
        .limit(10);

      for (const msg of recentMessages) {
        const subscriberUserId = msg.fromUserId;
        if (!subscriberUserId) continue;

        // Check if there's already a reply from the creator
        const hasReply = await db
          .select()
          .from(messages)
          .where(
            and(
              eq(messages.fromUserId, creatorUserId),
              eq(messages.toUserId, subscriberUserId),
              sql`${messages.createdAt} > ${msg.createdAt}`
            )
          )
          .limit(1);

        if (hasReply.length > 0) continue; // Already replied

        // Get conversation history
        const history = await getConversationHistory(creatorUserId, subscriberUserId, 15);
        if (history.length === 0) continue;

        // Get creator info for PPV pricing
        const [creator] = await db
          .select()
          .from(creators)
          .where(eq(creators.userId, creatorUserId))
          .limit(1);

        const ppvPrice = creator?.vipPrice || 9.99;

        // Build messages for OpenAI
        const aiMessages = history
          .reverse()
          .map((m) => ({
            role: m.fromUserId === creatorUserId ? "assistant" : "user",
            content: m.content || "[Media message]",
          }));

        const lastMessage = aiMessages[aiMessages.length - 1];
        if (lastMessage.role !== "user") continue;

        const rateCheck = await checkAiRateLimits();
        if (!rateCheck.allowed) {
          return NextResponse.json({
            success: true,
            processed: processedCount,
            reason: rateCheck.reason,
            timestamp: new Date().toISOString(),
          });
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
          console.error("[AI Auto-Reply Cron] Groq error:", await response.text());
          continue;
        }

        const data = await response.json();
        const content = data.choices?.[0]?.message?.content;

        if (!content) continue;

        // Parse JSON response
        let aiResponse;
        try {
          aiResponse = JSON.parse(content);
        } catch {
          aiResponse = { type: "text", message: content };
        }

        // Record PPV offer if made
        if (aiResponse.type === "ppv") {
          await recordPpvOffer(creatorUserId);
        }

        // Send the AI reply
        const messageAt = new Date();
        const [reply] = await db.insert(messages).values({
          fromUserId: creatorUserId,
          toUserId: subscriberUserId,
          content: aiResponse.message,
          isPpv: aiResponse.type === "ppv",
          ppvPrice: aiResponse.type === "ppv" ? ppvPrice.toString() : null,
          isRead: false,
          createdAt: messageAt,
        }).returning();

        // Update conversation
        const [p1, p2] = [creatorUserId, subscriberUserId].sort();
        const isP1Sender = creatorUserId === p1;
        await db.insert(conversations).values({
          participant1Id: p1,
          participant2Id: p2,
          lastMessageId: reply.id,
          lastMessageContent: aiResponse.message?.trim() || "[AI Reply]",
          lastMessageAt: messageAt,
          lastMessageSenderId: creatorUserId,
          unreadCountUser1: isP1Sender ? 0 : 1,
          unreadCountUser2: isP1Sender ? 1 : 0,
          createdAt: messageAt,
          updatedAt: messageAt,
        }).onConflictDoUpdate({
          target: [conversations.participant1Id, conversations.participant2Id],
          set: {
            lastMessageId: reply.id,
            lastMessageContent: aiResponse.message?.trim() || "[AI Reply]",
            lastMessageAt: messageAt,
            lastMessageSenderId: creatorUserId,
            unreadCountUser1: isP1Sender
              ? conversations.unreadCountUser1
              : sql`${conversations.unreadCountUser1} + 1`,
            unreadCountUser2: isP1Sender
              ? sql`${conversations.unreadCountUser2} + 1`
              : conversations.unreadCountUser2,
            updatedAt: messageAt,
          },
        });

        processedCount++;
        console.log(`[AI Auto-Reply Cron] Sent reply to ${subscriberUserId} from ${creatorUserId}`);
      }
    }

    return NextResponse.json({
      success: true,
      processed: processedCount,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[AI Auto-Reply Cron] Error:", err);
    return NextResponse.json(
      { error: "Failed to process AI auto-replies" },
      { status: 500 }
    );
  }
}
