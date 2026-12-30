import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireLandlord, canManage, managedWhere } from "@/lib/landlord";

export async function GET() {
  const landlord = await requireLandlord(); // landlords only (tenants and signed-out users are redirected)
  const tickets = await prisma.ticket.findMany({
    where: managedWhere(landlord, "ticket"),
    include: {
      tenant: { select: { id: true, name: true, phone: true } },
      unit: { select: { unitNumber: true } },
      vendor: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(tickets);
}

export async function POST(request) {
  const landlord = await requireLandlord(); // landlords only (tenants and signed-out users are redirected)
  const body = await request.json();
  const { tenantId, unitId, category, description, priority } = body;

  if (!tenantId || !unitId || !category || !description || !priority) {
    return NextResponse.json({ error: "All fields are required" }, { status: 400 });
  }

  if (unitId && !(await canManage(landlord, "unit", unitId))) {
    return NextResponse.json({ error: "Unit not found" }, { status: 404 });
  }
  if (tenantId && !(await canManage(landlord, "tenant", tenantId))) {
    return NextResponse.json({ error: "Tenant not found" }, { status: 404 });
  }

  const ticket = await prisma.ticket.create({
    data: { tenantId, unitId, category, description, priority },
  });

  return NextResponse.json(ticket, { status: 201 });
}
