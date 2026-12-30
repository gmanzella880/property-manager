import prisma from "@/lib/prisma";
import { requireLandlord, getSelectedPropertyId } from "@/lib/landlord";
import { alertChannels } from "@/lib/ticket-alerts";
import TicketAlerts from "./ticket-alerts";

export const dynamic = "force-dynamic";

export const metadata = { title: "Settings — PropertyBase" };

export default async function Settings() {
  const landlord = await requireLandlord();
  const propertyId = await getSelectedPropertyId(landlord);

  const property = propertyId
    ? await prisma.property.findUnique({ where: { id: propertyId }, select: { landlordId: true } })
    : null;

  const feedUrl = property
    ? `${process.env.NEXT_PUBLIC_BASE_URL || ""}/api/public/listings/${property.landlordId}`
    : null;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-500 mt-1">Property names and addresses are edited under Users.</p>
      </div>

      <TicketAlerts
        initial={{
          alertBySms: landlord.alertBySms,
          alertByEmail: landlord.alertByEmail,
          alertPhone: landlord.alertPhone || landlord.phone || "",
          alertEmail: landlord.alertEmail || landlord.email || "",
        }}
        channels={alertChannels()}
      />

      {feedUrl && (
        <div className="max-w-2xl bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900">Public website feed</h2>
          <p className="text-sm text-gray-500 mt-1">
            Paste this link into the website editor so the public site shows live vacancies and rent.
            It shares property names, addresses, and the unit number, rent and layout of vacant units only.
          </p>
          <code className="block mt-3 text-sm bg-gray-50 border border-gray-200 rounded-lg p-3 break-all select-all">
            {feedUrl}
          </code>
        </div>
      )}
    </div>
  );
}
