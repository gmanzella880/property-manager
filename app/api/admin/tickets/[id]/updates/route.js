import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireLandlord, canManage } from "@/lib/landlord";

export async function POST(request, { params }) {
  const landlord = await requireLandlord(); // landlords only (tenants and signed-out users are redirected)
  const { id } = await params;
  if (!(await canManage(landlord, "ticket", id))) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }
  const body = await request.json();
  const { message, from } = body;

  if (!message || !from) {
    return NextResponse.json({ error: "Message and from are required" }, { status: 400 });
  }

  const update = await prisma.ticketUpdate.create({
    data: { ticketId: id, message, from },
  });

  return NextResponse.json(update, { status: 201 });
}
