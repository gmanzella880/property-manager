import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireLandlord } from "@/lib/landlord";
import { isEmail, normalizePhone } from "@/lib/ticket-alerts";

// Saves the signed-in manager's own alert choices; nobody else's can be changed here.
export async function PUT(request) {
  const landlord = await requireLandlord();
  const body = await request.json();
  const alertBySms = body.alertBySms === true;
  const alertByEmail = body.alertByEmail === true;
  const emailText = String(body.alertEmail ?? "").trim();
  const phoneText = String(body.alertPhone ?? "").trim();
  const alertPhone = phoneText ? normalizePhone(phoneText) : null;

  if ((phoneText || alertBySms) && !alertPhone) {
    return NextResponse.json({ error: "Enter a valid phone number, for example (555) 123-4567" }, { status: 400 });
  }
  if ((emailText || alertByEmail) && !isEmail(emailText)) {
    return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
  }

  const saved = await prisma.landlord.update({
    where: { id: landlord.id },
    data: { alertBySms, alertByEmail, alertPhone, alertEmail: emailText || null },
    select: { alertBySms: true, alertByEmail: true, alertPhone: true, alertEmail: true },
  });
  return NextResponse.json(saved);
}
