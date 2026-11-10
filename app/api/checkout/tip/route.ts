import { NextRequest } from "next/server";
import { POST as sendTip } from "@/app/api/tips/send/route";

export async function POST(req: NextRequest) {
  return sendTip(req);
}
