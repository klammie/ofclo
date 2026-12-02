// app/api/auth/signup/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { user, verification } from "@/db/schema";
import { eq } from "drizzle-orm";
import { sendEmail, APP_NAME } from "@/lib/resend";
import { VerificationCodeTemplate } from "@/lib/emails/templates";
import { randomInt, randomUUID } from "crypto";
import { hashPassword } from "better-auth/crypto";
import { z } from "zod";
import { createElement } from "react";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = z.object({
      name: z.string().trim().min(2).max(100),
      email: z.string().trim().email().transform((value) => value.toLowerCase()),
      password: z.string().min(8).max(128),
    }).safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid signup details" }, { status: 400 });
    }
    const { name, email, password } = parsed.data;

    // Check if user already exists
    const [existingUser] = await db
      .select()
      .from(user)
      .where(eq(user.email, email))
      .limit(1);

    if (existingUser) {
      return NextResponse.json(
        { error: "Email already registered" },
        { status: 400 }
      );
    }

    // Generate verification code
    const code = randomInt(100000, 1000000).toString();
    const hashedCode = await import("bcryptjs").then(({ default: bcrypt }) => bcrypt.hash(code, 12));
    const passwordHash = await hashPassword(password);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    // Store only verification and password hashes; never persist the plaintext password.
    const signupData = {
      hashedCode,
      passwordHash,
      name,
      email,
      attempts: 0,
    };

    // Check if there's an existing verification for this email and update it
    const existingVerification = await db
      .select()
      .from(verification)
      .where(eq(verification.identifier, email))
      .limit(1);

    if (existingVerification.length > 0) {
      await db
        .update(verification)
        .set({
          value: JSON.stringify(signupData),
          expiresAt,
          updatedAt: new Date(),
        })
        .where(eq(verification.identifier, email));
    } else {
      await db.insert(verification).values({
        id: randomUUID(),
        identifier: email,
        value: JSON.stringify(signupData),
        expiresAt,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }

    // Send email with the code
    await sendEmail({
      to: email,
      subject: `Verify your ${APP_NAME} account`,
      react: createElement(VerificationCodeTemplate, { code, name }),
    });

    console.log(`[Signup] Verification code sent to ${email}`);

    return NextResponse.json({
      success: true,
      message: "Verification code sent successfully",
    });
  } catch (err) {
    console.error("[Signup] Error:", err);
    return NextResponse.json(
      { error: "Failed to send verification code" },
      { status: 500 }
    );
  }
}