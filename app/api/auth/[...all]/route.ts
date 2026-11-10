import { randomUUID } from "node:crypto";
import { compare } from "bcryptjs";
import { hashPassword } from "better-auth/crypto";
import { and, eq, sql } from "drizzle-orm";
import { NextRequest } from "next/server";
import { auth } from "@/app/lib/auth";
import { db } from "@/db";
import { account, user } from "@/db/schema";
import { toNextJsHandler } from "better-auth/next-js";

const handlers = toNextJsHandler(auth);

export const GET = handlers.GET;

export async function POST(request: NextRequest) {
  if (request.nextUrl.pathname.endsWith("/sign-in/email")) {
    let body: { email?: unknown; password?: unknown };
    try {
      body = await request.clone().json();
    } catch {
      return handlers.POST(request);
    }

    if (typeof body.email === "string" && typeof body.password === "string") {
      const email = body.email.trim().toLowerCase();
      const [legacyUser] = await db
        .select()
        .from(user)
        .where(sql`lower(${user.email}) = ${email}`)
        .limit(1);

      if (legacyUser?.password) {
        const [credentialAccount] = await db
          .select({ id: account.id })
          .from(account)
          .where(
            and(
              eq(account.userId, legacyUser.id),
              eq(account.providerId, "credential"),
            ),
          )
          .limit(1);

        if (
          !credentialAccount &&
          (await compare(body.password, legacyUser.password))
        ) {
          const now = new Date();
          await db.insert(account).values({
            id: randomUUID(),
            accountId: legacyUser.id,
            providerId: "credential",
            userId: legacyUser.id,
            password: await hashPassword(body.password),
            createdAt: now,
            updatedAt: now,
          });
        }
      }
    }
  }

  return handlers.POST(request);
}