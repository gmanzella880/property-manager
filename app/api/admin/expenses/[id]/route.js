import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireLandlord, canManage } from "@/lib/landlord";

export async function PUT(request, { params }) {
  const landlord = await requireLandlord(); // landlords only (tenants and signed-out users are redirected)
  const { id } = await params;
  if (!(await canManage(landlord, "expense", id))) {
    return NextResponse.json({ error: "Expense not found" }, { status: 404 });
  }
  const body = await request.json();

  if (body.unitId && !(await canManage(landlord, "unit", body.unitId))) {
    return NextResponse.json({ error: "Unit not found" }, { status: 404 });
  }
  if (body.vendorId && !(await canManage(landlord, "vendor", body.vendorId))) {
    return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
  }

  const data = {};
  if (body.description !== undefined) data.description = body.description;
  if (body.amount !== undefined) data.amount = parseInt(body.amount);
  if (body.unitId !== undefined) data.unitId = body.unitId;
  if (body.vendorId !== undefined) data.vendorId = body.vendorId || null;
  if (body.receiptUrl !== undefined) data.receiptUrl = body.receiptUrl || null;

  const expense = await prisma.expense.update({
    where: { id },
    data,
  });

  return NextResponse.json(expense);
}

export async function DELETE(request, { params }) {
  const landlord = await requireLandlord(); // landlords only (tenants and signed-out users are redirected)
  const { id } = await params;
  if (!(await canManage(landlord, "expense", id))) {
    return NextResponse.json({ error: "Expense not found" }, { status: 404 });
  }
  await prisma.expense.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
