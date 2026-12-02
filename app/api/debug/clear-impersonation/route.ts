// app/api/debug/clear-impersonation/route.ts
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const cookieStore = await cookies();
  
  const impersonationCookie = cookieStore.get("impersonation_state");
  if (impersonationCookie) cookieStore.delete("impersonation_state");
  
  return NextResponse.json({ 
    success: true,
    message: "Impersonation cookies cleared",
    hadImpersonationCookie: !!impersonationCookie,
  });
}