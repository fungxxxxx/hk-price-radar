import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { STORE_IDS } from "@/lib/stores";
import type { PriceAlert } from "@/lib/types";

const CreateAlertSchema = z.object({
  productId: z.string().min(1),
  targetPrice: z.number().positive(),
  stores: z
    .array(z.enum(["wellcome", "pns", "mannings", "watsons", "cuapp"]))
    .optional(),
  channel: z.enum(["in_app", "email", "telegram", "webhook"]).default("in_app"),
});

// In-memory demo store; replace with Prisma / PostgreSQL `alerts` table in production.
const memoryAlerts = new Map<string, PriceAlert>();

export async function GET() {
  return NextResponse.json({
    dataSource: "in-memory-demo",
    alerts: Array.from(memoryAlerts.values()),
  });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = CreateAlertSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid alert payload", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const alert: PriceAlert = {
    id: `alert-${parsed.data.productId}`,
    productId: parsed.data.productId,
    targetPrice: parsed.data.targetPrice,
    stores: parsed.data.stores ?? STORE_IDS,
    channel: parsed.data.channel,
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  memoryAlerts.set(alert.productId, alert);

  return NextResponse.json({ alert }, { status: 201 });
}
