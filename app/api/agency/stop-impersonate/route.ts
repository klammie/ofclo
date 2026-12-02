// app/api/agency/stop-impersonate/route.ts
import { NextRequest, NextResponse } from "next/server";
import { cookies, headers } from "next/headers";
import { auth } from "@/lib/auth";


export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  
  try {
    const cookieStore = await cookies();
    
    // Remove impersonation cookies
    cookieStore.delete("impersonation_state");

    console.log(`[Agency] Stopped impersonating`);

    return NextResponse.json({ 
      success: true,
      redirectTo: "/dashboard/agency"
    });
  } catch (err) {
    console.error("[Stop Impersonate] Error:", err);
    return NextResponse.json({ error: "Failed to stop impersonation" }, { status: 500 });
  }
}