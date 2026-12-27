-- IF NOT EXISTS: some dev databases already have this column without a migration.
ALTER TABLE "Workspace" ADD COLUMN IF NOT EXISTS "accessKeyHash" TEXT NOT NULL;
