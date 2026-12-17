import { seg } from "@/lib/backend-request";
import { NextRequest } from "next/server";
import { proxy } from "@/lib/proxy";

export const PATCH = async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) =>
  proxy(req, `/jobs/${seg((await params).id)}/status`, { auth: "required" });
