-- Additive and safe for installations that previously used `db push`.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "ygElective" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "ygReminders" JSONB;
CREATE TABLE IF NOT EXISTS "FeedReaction" (
  "userId" TEXT NOT NULL, "itemId" TEXT NOT NULL, "kind" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "FeedReaction_pkey" PRIMARY KEY ("userId", "itemId", "kind")
);
CREATE TABLE IF NOT EXISTS "FeedComment" (
  "id" TEXT NOT NULL, "itemId" TEXT NOT NULL, "userId" TEXT NOT NULL, "text" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "FeedComment_pkey" PRIMARY KEY ("id")
);
CREATE TABLE IF NOT EXISTS "FeedSend" (
  "id" TEXT NOT NULL, "itemId" TEXT NOT NULL, "fromId" TEXT NOT NULL, "toId" TEXT NOT NULL, "note" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "seenAt" TIMESTAMP(3),
  CONSTRAINT "FeedSend_pkey" PRIMARY KEY ("id")
);
CREATE TABLE IF NOT EXISTS "StudyProgress" (
  "userId" TEXT NOT NULL, "data" JSONB NOT NULL, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "StudyProgress_pkey" PRIMARY KEY ("userId")
);
CREATE INDEX IF NOT EXISTS "FeedReaction_itemId_kind_idx" ON "FeedReaction"("itemId", "kind");
CREATE INDEX IF NOT EXISTS "FeedComment_itemId_createdAt_id_idx" ON "FeedComment"("itemId", "createdAt", "id");
DROP INDEX IF EXISTS "FeedComment_itemId_createdAt_idx";
CREATE INDEX IF NOT EXISTS "FeedSend_toId_createdAt_idx" ON "FeedSend"("toId", "createdAt");
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FeedReaction_userId_fkey' AND conrelid = '"FeedReaction"'::regclass) THEN
    ALTER TABLE "FeedReaction" ADD CONSTRAINT "FeedReaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FeedComment_userId_fkey' AND conrelid = '"FeedComment"'::regclass) THEN
    ALTER TABLE "FeedComment" ADD CONSTRAINT "FeedComment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FeedSend_fromId_fkey' AND conrelid = '"FeedSend"'::regclass) THEN
    ALTER TABLE "FeedSend" ADD CONSTRAINT "FeedSend_fromId_fkey" FOREIGN KEY ("fromId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FeedSend_toId_fkey' AND conrelid = '"FeedSend"'::regclass) THEN
    ALTER TABLE "FeedSend" ADD CONSTRAINT "FeedSend_toId_fkey" FOREIGN KEY ("toId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'StudyProgress_userId_fkey' AND conrelid = '"StudyProgress"'::regclass) THEN
    ALTER TABLE "StudyProgress" ADD CONSTRAINT "StudyProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
