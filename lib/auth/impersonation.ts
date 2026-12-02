import { createHmac, timingSafeEqual } from "node:crypto";

export type ImpersonationState = {
  originalUserId: string;
  impersonatingUserId: string;
  expiresAt: number;
};

function secret() {
  const value = process.env.BETTER_AUTH_SECRET;
  if (!value) throw new Error("BETTER_AUTH_SECRET is not configured");
  return value;
}

export function signImpersonationState(state: ImpersonationState): string {
  const payload = Buffer.from(JSON.stringify(state)).toString("base64url");
  const signature = createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyImpersonationState(value: string | undefined): ImpersonationState | null {
  if (!value) return null;
  const parts = value.split(".");
  if (parts.length !== 2) return null;

  const [payload, signature] = parts;
  const expected = createHmac("sha256", secret()).update(payload).digest("base64url");
  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (
    signatureBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(signatureBuffer, expectedBuffer)
  ) {
    return null;
  }

  try {
    const state = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as ImpersonationState;
    if (
      typeof state.originalUserId !== "string" ||
      typeof state.impersonatingUserId !== "string" ||
      typeof state.expiresAt !== "number" ||
      state.expiresAt <= Date.now()
    ) {
      return null;
    }
    return state;
  } catch {
    return null;
  }
}
