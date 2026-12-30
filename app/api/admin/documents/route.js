import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireLandlord, canManage, managedWhere } from "@/lib/landlord";

export async function GET() {
  const landlord = await requireLandlord(); // landlords only (tenants and signed-out users are redirected)
  const documents = await prisma.document.findMany({
    where: managedWhere(landlord, "document"),
    include: {
      tenant: { select: { name: true } },
      unit: { select: { unitNumber: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(documents);
}

export async function POST(request) {
  const landlord = await requireLandlord(); // landlords only (tenants and signed-out users are redirected)
  const body = await request.json();
  const { fileName, fileUrl, type, tenantId, unitId, ticketId, applicantId, expiryDate, uploadedBy } = body;

  if (!fileName || !fileUrl || !type) {
    return NextResponse.json({ error: "fileName, fileUrl, and type are required" }, { status: 400 });
  }

  if (tenantId && !(await canManage(landlord, "tenant", tenantId))) {
    return NextResponse.json({ error: "Tenant not found" }, { status: 404 });
  }
  if (unitId && !(await canManage(landlord, "unit", unitId))) {
    return NextResponse.json({ error: "Unit not found" }, { status: 404 });
  }
  if (ticketId && !(await canManage(landlord, "ticket", ticketId))) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }
  if (applicantId && !(await canManage(landlord, "applicant", applicantId))) {
    return NextResponse.json({ error: "Applicant not found" }, { status: 404 });
  }

  const document = await prisma.document.create({
    data: {
      fileName,
      fileUrl,
      type,
      tenantId: tenantId || null,
      unitId: unitId || null,
      ticketId: ticketId || null,
      applicantId: applicantId || null,
      expiryDate: expiryDate ? new Date(expiryDate) : null,
      uploadedBy: uploadedBy || "admin",
    },
  });

  return NextResponse.json(document, { status: 201 });
}
