// app/api/auth/verify-code/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { verification, user, profiles } from "@/db/schema";
import { eq, and, gt } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { safeJsonParse } from "@/lib/utils/safe-json";
import { randomUUID } from "crypto";
import { account } from "@/db/schema";

export async function POST(req: NextRequest) {
  try {
    const { email, code } = await req.json();
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const codeValue = typeof code === "string" ? code.trim() : "";

    if (!normalizedEmail || !/^\d{6}$/.test(codeValue)) {
      return NextResponse.json(
        { error: "Email and a valid 6-digit code are required" },
        { status: 400 }
      );
    }

    // Find verification record
    const [verificationRecord] = await db
      .select()
      .from(verification)
      .where(
        and(
          eq(verification.identifier, normalizedEmail),
          gt(verification.expiresAt, new Date()) // Not expired
        )
      )
      .limit(1);

    if (!verificationRecord) {
      return NextResponse.json(
        { error: "Invalid or expired verification code" },
        { status: 400 }
      );
    }

    // Parse the signup data from verification.value
    const signupData = safeJsonParse(verificationRecord.value) as Record<string, unknown> | null;
    if (!signupData || typeof signupData !== 'object' || !('hashedCode' in signupData)) {
      return NextResponse.json(
        { error: "Invalid verification data" },
        { status: 400 }
      );
    }

    // Verify the code matches using bcrypt
    const attempts = typeof signupData.attempts === "number" ? signupData.attempts : 0;
    if (attempts >= 5) {
      await db.delete(verification).where(eq(verification.identifier, normalizedEmail));
      return NextResponse.json({ error: "Too many attempts" }, { status: 429 });
    }

    const isValidCode = await bcrypt.compare(codeValue, signupData.hashedCode as string);
    if (!isValidCode) {
      await db.update(verification)
        .set({
          value: JSON.stringify({ ...signupData, attempts: attempts + 1 }),
          updatedAt: new Date(),
        })
        .where(eq(verification.identifier, normalizedEmail));
      return NextResponse.json(
        { error: "Invalid verification code" },
        { status: 400 }
      );
    }

    // Check if user already exists (double-check)
    const [existingUser] = await db
      .select()
      .from(user)
      .where(eq(user.email, normalizedEmail))
      .limit(1);

    if (existingUser) {
      return NextResponse.json(
        { error: "Email already registered" },
        { status: 400 }
      );
    }

    // Use Better Auth's signUp API to create the user with proper password hashing
    if (
      typeof signupData.email !== "string" ||
      typeof signupData.name !== "string" ||
      typeof signupData.passwordHash !== "string"
    ) {
      return NextResponse.json({ error: "Invalid verification data" }, { status: 400 });
    }

    const userId = randomUUID();
    const now = new Date();
    await db.insert(user).values({
      id: userId,
      name: signupData.name,
      email: signupData.email,
      emailVerified: true,
      role: "user",
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(account).values({
      id: randomUUID(),
      accountId: userId,
      providerId: "credential",
      userId,
      password: signupData.passwordHash,
      createdAt: now,
      updatedAt: now,
    });

    // Create profile for the user
    const username = normalizedEmail.split("@")[0].toLowerCase().replace(/[^a-z0-9]/g, "");
    await db.insert(profiles).values({
      id: userId,
      username: `${username}${Date.now()}`,
      bio: null,
      avatarUrl: null,
      coverUrl: null,
      location: null,
      website: null,
    });

    // Mark email as verified in the database
    await db
      .update(user)
      .set({ emailVerified: true })
      .where(eq(user.id, userId));

    // Delete the verification record after successful verification
    await db
      .delete(verification)
      .where(eq(verification.identifier, normalizedEmail));

    console.log(`[VerifyCode] User created and email verified`);

    return NextResponse.json({
      success: true,
      message: "Account created and email verified successfully",
    });
  } catch (err) {
    console.error("[VerifyCode] Error:", err);
    return NextResponse.json(
      { error: "Failed to verify code" },
      { status: 500 }
    );
  }
}
