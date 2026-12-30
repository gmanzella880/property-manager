-- How each property manager wants to hear about new maintenance tickets.
-- alertPhone / alertEmail are null until set; the account's own phone / email is used then.
ALTER TABLE "Landlord" ADD COLUMN "alertByEmail" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "alertBySms" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "alertEmail" TEXT,
ADD COLUMN "alertPhone" TEXT;
