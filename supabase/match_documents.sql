-- Supabase RPC function for vector similarity search
-- Run this in the Supabase SQL Editor

CREATE OR REPLACE FUNCTION match_documents(
  query_embedding vector(768),
  match_count int DEFAULT 5
)
RETURNS TABLE (
  id uuid,
  content text,
  metadata jsonb,
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    d.id,
    d.content,
    d.metadata,
    1 - (d.embedding <=> query_embedding) AS similarity
  FROM "Document" d
  ORDER BY d.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
