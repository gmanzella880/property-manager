import prisma from "@/lib/prisma";
import { requireLandlord, managedWhere } from "@/lib/landlord";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import TicketDetail from "./ticket-detail";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { id } = await params;
  const landlord = await requireLandlord();
  const ticket = await prisma.ticket.findFirst({ where: { id, ...managedWhere(landlord, "ticket") }, select: { category: true } });
  return { title: ticket ? `${ticket.category} Ticket — PropertyBase` : "Ticket Not Found" };
}

export default async function TicketDetailPage({ params }) {
  const landlord = await requireLandlord();
  const { id } = await params;
  const ticket = await prisma.ticket.findFirst({
    where: { id, ...managedWhere(landlord, "ticket") },
    include: {
      tenant: { select: { id: true, name: true, phone: true } },
      unit: { select: { unitNumber: true } },
      vendor: true,
      updates: { orderBy: { createdAt: "asc" } },
      documents: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!ticket) notFound();

  // A manager's own vendors, plus whoever is already assigned so the current choice still
  // shows. (Super admins get every vendor; Prisma ignores an empty filter inside OR.)
  const vendors = await prisma.vendor.findMany({
    where: landlord.role === "super_admin"
      ? {}
      : { OR: [managedWhere(landlord, "vendor"), { id: ticket.vendorId ?? "" }] },
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <Link href="/admin/tickets" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4">
        <ArrowLeft className="w-4 h-4" /> Back to Tickets
      </Link>

      <TicketDetail
        ticket={JSON.parse(JSON.stringify(ticket))}
        vendors={JSON.parse(JSON.stringify(vendors))}
      />
    </div>
  );
}
