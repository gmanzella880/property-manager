import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireLandlord, canManage, managedWhere } from "@/lib/landlord";

export async function GET(request, { params }) {
  const landlord = await requireLandlord(); // landlords only (tenants and signed-out users are redirected)
  const { id } = await params;
  if (!(await canManage(landlord, "vendor", id))) {
    return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
  }
  const vendor = await prisma.vendor.findUnique({
    where: { id },
    include: {
      tickets: {
        where: managedWhere(landlord, "ticket"),
        include: { unit: { select: { unitNumber: true } } },
        orderBy: { createdAt: "desc" },
      },
      expenses: {
        where: managedWhere(landlord, "expense"),
        include: { unit: { select: { unitNumber: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!vendor) {
    return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
  }
  return NextResponse.json(vendor);
}

export async function PUT(request, { params }) {
  const landlord = await requireLandlord(); // landlords only (tenants and signed-out users are redirected)
  const { id } = await params;
  if (!(await canManage(landlord, "vendor", id))) {
    return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
  }
  const body = await request.json();

  const data = {};
  if (body.name !== undefined) data.name = body.name;
  if (body.phone !== undefined) data.phone = body.phone;
  if (body.email !== undefined) data.email = body.email || null;
  if (body.specialty !== undefined) data.specialty = body.specialty;

  const vendor = await prisma.vendor.update({
    where: { id },
    data,
  });

  return NextResponse.json(vendor);
}

export async function DELETE(request, { params }) {
  const landlord = await requireLandlord(); // landlords only (tenants and signed-out users are redirected)
  const { id } = await params;
  if (!(await canManage(landlord, "vendor", id))) {
    return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
  }
  await prisma.vendor.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
