// lib/auth/guard.ts
// Server-only helpers for protecting pages and API routes.
// Drop-in replacement for the old NextAuth requireRole().

import { auth } from "@/lib/auth";
import { headers, cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { agencyCreators, agencies, creators, user } from "@/db/schema";
import { and, eq, isNull } from "drizzle-orm";
import { verifyImpersonationState } from "@/lib/auth/impersonation";

type Role = "admin" | "agency" | "creator" | "user";

// ── getSession ────────────────────────────────────────────────────────────────
// Use in Server Components and Route Handlers.
// Returns null if unauthenticated — does NOT redirect.

export async function getSession() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  return session;   // { session, user } | null
}

// ── requireAuth ───────────────────────────────────────────────────────────────
// Redirects to /login if no session exists.
// Returns the full { session, user } object.

export async function requireAuth() {
  const data = await getSession();
  if (!data) redirect("/login");
  return data;
}

// ── requireRole ───────────────────────────────────────────────────────────────
// Redirects to /login if no session, /unauthorized if role doesn't match.
// Pass one or more accepted roles.
//
// Usage in Server Components:
//   const { user } = await requireRole("admin");
//   const { user } = await requireRole("admin", "agency");

export async function requireRole(...allowedRoles: Role[]) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  // Check for impersonation cookies
  const cookieStore = await cookies();
  const signedState = verifyImpersonationState(
    cookieStore.get("impersonation_state")?.value,
  );
  const impersonatingUserId = signedState?.impersonatingUserId;
  const originalUserId = signedState?.originalUserId;

  let effectiveUser = session.user;
  let isImpersonating = false;

  // If impersonating, get the impersonated user's data
  if (
    impersonatingUserId &&
    originalUserId &&
    originalUserId === session.user.id
  ) {
    const [impersonatedUser, agency, creator] = await Promise.all([
      db.select().from(user).where(eq(user.id, impersonatingUserId)).limit(1).then((rows) => rows[0]),
      db.select().from(agencies).where(eq(agencies.userId, session.user.id)).limit(1).then((rows) => rows[0]),
      db.select().from(creators).where(eq(creators.userId, impersonatingUserId)).limit(1).then((rows) => rows[0]),
    ]);

    let relationship = null;
    if (agency && creator) {
      [relationship] = await db
        .select()
        .from(agencyCreators)
        .where(and(
          eq(agencyCreators.agencyId, agency.id),
          eq(agencyCreators.creatorId, creator.id),
          isNull(agencyCreators.archivedAt),
        ))
        .limit(1);
    }

    if (impersonatedUser && relationship) {
      effectiveUser = {
        id: impersonatedUser.id,
        name: impersonatedUser.name,
        email: impersonatedUser.email,
        role: impersonatedUser.role ?? "user",
        emailVerified: impersonatedUser.emailVerified,
        image: impersonatedUser.image,
        createdAt: impersonatedUser.createdAt,
        updatedAt: impersonatedUser.updatedAt,
        banned: impersonatedUser.banned ?? false,
        banReason: impersonatedUser.banReason,
        banExpires: impersonatedUser.banExpires,
      };
      isImpersonating = true;
    } else {
      cookieStore.delete("impersonation_state");
    }
  }

  // Check if user has required role
  if (!allowedRoles.includes(effectiveUser.role as Role)) {
    redirect("/unauthorized");
  }

  return {
    user: effectiveUser,
    session,
    isImpersonating,
    originalUserId: isImpersonating ? originalUserId : null,
  };
}

// ── requirePermission ────────────────────────────────────────────────────────
// Checks a specific permission using BetterAuth's admin plugin.
// More granular than requireRole — use when you need action-level checks.
//
// Usage:
//   await requirePermission({ payout: ["initiate"] })
//   await requirePermission({ creator: ["suspend", "ban"] })

export async function requirePermission(
  permission: Record<string, string[]>
) {
  const data = await requireAuth();

  const result = await auth.api.userHasPermission({
    body: {
      userId:     data.user.id,
      permission,
    },
  });

  if (!result.success) {
    redirect("/unauthorized");
  }

  return data;
}

// ── getSessionForApiRoute ─────────────────────────────────────────────────────
// For use inside Route Handlers (app/api/.../route.ts).
// Does NOT redirect — returns null so the handler can return a JSON 401.
//
// Usage:
//   export async function POST(req: NextRequest) {
//     const session = await getSessionForApiRoute(req);
//     if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
//   }

export async function getSessionForApiRoute(req: Request) {
  const session = await auth.api.getSession({
    headers: req.headers,
  });
  return session;
}

// ── assertRole (API route version) ───────────────────────────────────────────
// Same as requireRole but returns { session, error } instead of redirecting.
// Designed for Route Handlers.

export async function assertRole(req: Request, ...allowedRoles: Role[]) {
  const session = await auth.api.getSession({
    headers: req.headers,
  });

  if (!session) {
    return {
      session: null,
      error: new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }),
    };
  }

  if (!allowedRoles.includes(session.user.role as Role)) {
    return {
      session: null,
      error: new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { "Content-Type": "application/json" },
      }),
    };
  }

  return { session, error: null };
}

// ── assertPermission (API route version) ─────────────────────────────────────

export async function assertPermission(
  req: Request,
  permission: Record<string, string[]>
): Promise<
  | { session: Awaited<ReturnType<typeof auth.api.getSession>>; error: null }
  | { session: null; error: Response }
> {
  const session = await getSessionForApiRoute(req);

  if (!session) {
    return {
      session: null,
      error: new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      ),
    };
  }

  const result = await auth.api.userHasPermission({
    body: { userId: session.user.id, permission },
  });

  if (!result.success) {
    return {
      session: null,
      error: new Response(
        JSON.stringify({ error: "Forbidden — missing permission" }),
        { status: 403, headers: { "Content-Type": "application/json" } }
      ),
    };
  }

  return { session, error: null };
}