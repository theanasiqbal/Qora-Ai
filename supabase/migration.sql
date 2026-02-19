-- ============================================
-- Supabase SQL Migration for Qora-AI
-- Run this in the Supabase SQL Editor
-- ============================================

-- Enable pgvector extension for vector similarity search
CREATE EXTENSION IF NOT EXISTS vector;

-- ============================================
-- 1. User Table (replaces Prisma User model)
-- ============================================
CREATE TABLE IF NOT EXISTS "User" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  location TEXT,
  type TEXT,
  website TEXT,
  sources TEXT[] DEFAULT '{}',
  "subscriptionStatus" TEXT DEFAULT 'trial',
  "profileUrl" TEXT,
  bio TEXT,
  description TEXT,
  "createdAt" TIMESTAMPTZ DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 2. Feed Table (replaces Prisma Feed model)
-- ============================================
CREATE TABLE IF NOT EXISTS "Feed" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" TEXT NOT NULL,
  content TEXT NOT NULL,
  prompt TEXT NOT NULL,
  status TEXT DEFAULT 'draft',
  campaign TEXT,
  leads INT DEFAULT 0,
  impressions INT DEFAULT 0,
  published BOOLEAN DEFAULT FALSE,
  "scheduledOn" TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 3. Lead Table (replaces Prisma Lead model)
-- ============================================
CREATE TABLE IF NOT EXISTS "Lead" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" TEXT,
  "feedId" UUID REFERENCES "Feed"(id),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  status TEXT DEFAULT 'Pending',
  notes TEXT,
  type TEXT,
  "assignedAgentId" TEXT,
  "campaignId" TEXT,
  "campaignAssigned" BOOLEAN DEFAULT FALSE,
  "createdAt" TIMESTAMPTZ DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 4. Token Table (replaces Prisma Token model)
-- ============================================
CREATE TABLE IF NOT EXISTS "Token" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "appName" TEXT NOT NULL,
  "pageId" INT UNIQUE,
  "accessToken" TEXT NOT NULL,
  "expiresAt" TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 5. Campaign Table (replaces Prisma Campaign model)
-- ============================================
CREATE TABLE IF NOT EXISTS "Campaign" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  active BOOLEAN DEFAULT FALSE,
  platform TEXT,
  template TEXT,
  "createdAt" TIMESTAMPTZ DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 6. Create Indexes for Performance
-- ============================================
CREATE INDEX IF NOT EXISTS idx_user_userid ON "User"("userId");
CREATE INDEX IF NOT EXISTS idx_feed_userid ON "Feed"("userId");
CREATE INDEX IF NOT EXISTS idx_lead_feedid ON "Lead"("feedId");
CREATE INDEX IF NOT EXISTS idx_lead_userid ON "Lead"("userId");
CREATE INDEX IF NOT EXISTS idx_campaign_userid ON "Campaign"("userId");
CREATE INDEX IF NOT EXISTS idx_token_appname ON "Token"("appName");

-- ============================================
-- 7. Create Storage Bucket for File Uploads
-- ============================================
-- Run this in Supabase Dashboard > Storage > New Bucket
-- Bucket name: "qora-ai"
-- Set to Public if you want public URLs

-- ============================================
-- 8. (Optional) Vector Table for RAG
-- ============================================
-- Uncomment below if you want to use Supabase for vectors:
--
-- CREATE TABLE IF NOT EXISTS documents (
--   id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
--   content TEXT NOT NULL,
--   metadata JSONB,
--   embedding vector(1536),
--   "createdAt" TIMESTAMPTZ DEFAULT NOW()
-- );
--
-- CREATE INDEX ON documents USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
