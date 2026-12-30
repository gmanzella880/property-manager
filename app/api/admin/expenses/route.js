import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireLandlord, canManage, managedWhere } from "@/lib/landlord";

export async function GET() {
  const landlord = await requireLandlord(); // landlords only (tenants and signed-out users are redirected)
  const expenses = await prisma.expense.findMany({
    where: managedWhere(landlord, "expense"),
    include: {
      unit: { select: { unitNumber: true } },
      vendor: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(expenses);
}

export async function POST(request) {
  const landlord = await requireLandlord(); // landlords only (tenants and signed-out users are redirected)
  const body = await request.json();
  const { description, amount, unitId, vendorId, receiptUrl } = body;

  if (!description || amount == null || !unitId) {
    return NextResponse.json({ error: "description, amount, and unitId are required" }, { status: 400 });
  }

  if (unitId && !(await canManage(landlord, "unit", unitId))) {
    return NextResponse.json({ error: "Unit not found" }, { status: 404 });
  }
  if (vendorId && !(await canManage(landlord, "vendor", vendorId))) {
    return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
  }

  const expense = await prisma.expense.create({
    data: {
      description,
      amount: parseInt(amount),
      unitId,
      vendorId: vendorId || null,
      receiptUrl: receiptUrl || null,
    },
  });

  return NextResponse.json(expense, { status: 201 });
}
