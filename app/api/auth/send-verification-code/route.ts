// app/api/auth/send-verification-code/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { verification } from "@/db/schema";
import { eq } from "drizzle-orm";
import { sendEmail, APP_NAME } from "@/lib/resend";
import { VerificationCodeTemplate } from "@/lib/emails/templates";
import { randomInt, randomUUID } from "crypto";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { safeJsonParse } from "@/lib/utils/safe-json";
import { createElement } from "react";

export async function POST(req: NextRequest) {
  try {
    const parsed = z.object({
      email: z.string().trim().email().transform((value) => value.toLowerCase()),
    }).safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400 }
      );
    }
    const { email } = parsed.data;

    // Generate 6-digit code
    const code = randomInt(100000, 1000000).toString();

    // Hash the code before storing
    const hashedCode = await bcrypt.hash(code, 12);

    // Set expiration to 15 minutes from now
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    let name = "there";

    // Store or update verification code
    const existingVerification = await db
      .select()
      .from(verification)
      .where(eq(verification.identifier, email))
      .limit(1);

    if (existingVerification.length > 0) {
      // If there's existing data, preserve it and just update the code
      const existingData = safeJsonParse(existingVerification[0].value, {}) as Record<string, unknown>;
      if (typeof existingData.name === "string") {
        name = existingData.name;
      }

      await db
        .update(verification)
        .set({
          value: JSON.stringify({ ...existingData, hashedCode, attempts: 0 }),
          expiresAt,
          updatedAt: new Date(),
        })
        .where(eq(verification.identifier, email));
    } else {
      // No existing data, just store the code
      await db.insert(verification).values({
        id: randomUUID(),
        identifier: email,
        value: JSON.stringify({ hashedCode }),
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

    console.log(`[SendVerificationCode] Code sent to ${email}`);

    return NextResponse.json({
      success: true,
      message: "Verification code sent successfully",
    });
  } catch (err) {
    console.error("[SendVerificationCode] Error:", err);
    return NextResponse.json(
      { error: "Failed to send verification code" },
      { status: 500 }
    );
  }
}
