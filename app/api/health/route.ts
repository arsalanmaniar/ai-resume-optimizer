import { NextResponse } from "next/server";
import { validateCoreEnv, isBillingConfigured } from "@/lib/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Liveness/readiness probe. Reports core config validity without leaking values. */
export async function GET() {
  const core = validateCoreEnv();
  return NextResponse.json(
    {
      status: core.ok ? "ok" : "misconfigured",
      time: new Date().toISOString(),
      checks: {
        coreEnv: core.ok,
        billingConfigured: isBillingConfigured(),
      },
      ...(core.ok ? {} : { problems: core.problems }),
    },
    { status: core.ok ? 200 : 503 }
  );
}
