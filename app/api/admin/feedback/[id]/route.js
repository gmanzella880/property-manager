import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireLandlord, canManage } from "@/lib/landlord";

export async function PUT(request, { params }) {
  const landlord = await requireLandlord(); // landlords only (tenants and signed-out users are redirected)
  const { id } = await params;
  if (!(await canManage(landlord, "feedback", id))) {
    return NextResponse.json({ error: "Feedback not found" }, { status: 404 });
  }
  const body = await request.json();

  const feedback = await prisma.feedback.update({
    where: { id },
    data: { status: body.status },
  });

  return NextResponse.json(feedback);
}

export async function DELETE(request, { params }) {
  const landlord = await requireLandlord(); // landlords only (tenants and signed-out users are redirected)
  const { id } = await params;
  if (!(await canManage(landlord, "feedback", id))) {
    return NextResponse.json({ error: "Feedback not found" }, { status: 404 });
  }
  await prisma.feedback.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
