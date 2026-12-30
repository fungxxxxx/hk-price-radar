import { NextResponse } from "next/server";
import { getProductById } from "@/lib/adapters/registry";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const item = await getProductById(id);

  if (!item) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  return NextResponse.json({ dataSource: "demo-cache", data: item });
}
