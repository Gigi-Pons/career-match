-- Existing swipes used a string identity ("demo-recruiter"), which cannot
-- become a foreign key to recruiters.id (UUID). Remove those demo rows
-- before enforcing the Recruiter relationship.
DELETE FROM "swipes" WHERE "recruiter_id" = 'demo-recruiter';

-- Recruiter accounts (Auth0 subject stored in auth0_id; internal UUID is id)
CREATE TABLE "recruiters" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "auth0_id" TEXT NOT NULL,
    "email" TEXT,
    "name" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "recruiters_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "recruiters_auth0_id_key" ON "recruiters"("auth0_id");

-- recruiter_id must be UUID to match recruiters.id.
-- Any remaining non-UUID swipe rows would fail this cast; delete orphans first.
DELETE FROM "swipes"
WHERE "recruiter_id" !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';

ALTER TABLE "swipes"
ALTER COLUMN "recruiter_id" SET DATA TYPE UUID USING ("recruiter_id"::uuid);

ALTER TABLE "swipes"
ADD CONSTRAINT "swipes_recruiter_id_fkey"
FOREIGN KEY ("recruiter_id") REFERENCES "recruiters"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
