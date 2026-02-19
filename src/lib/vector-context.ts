import { qdrant, COLLECTION_NAME, ensureCollection } from "./qdrant";
import { generateEmbedding } from "./gemini";
import { v4 as uuidv4 } from "uuid";

export async function searchSimilarDocs(query: string, topK: number = 5): Promise<string> {
  try {
    await ensureCollection();

    // Generate embedding for the query
    const queryEmbedding = await generateEmbedding(query);

    // Search using Qdrant
    const searchResult = await qdrant.search(COLLECTION_NAME, {
      vector: queryEmbedding,
      limit: topK,
    });

    if (!searchResult || searchResult.length === 0) {
      return "";
    }

    // Combine matched document contents
    const context = searchResult
      .map((item) => item.payload?.content as string)
      .filter(Boolean)
      .join("\n\n");

    return context;
  } catch (err) {
    console.error("Error in searchSimilarDocs:", err);
    return "";
  }
}

// Helper to index text into Qdrant
export async function indexDocument(
  content: string,
  metadata: Record<string, any> = {}
): Promise<void> {
  try {
    await ensureCollection();

    // Split content into chunks (~500 chars each)
    const chunks = chunkText(content, 500);

    for (const chunk of chunks) {
      const embedding = await generateEmbedding(chunk);

      await qdrant.upsert(COLLECTION_NAME, {
        points: [
          {
            id: uuidv4(),
            vector: embedding,
            payload: {
              content: chunk,
              ...metadata,
            },
          },
        ],
      });
    }
    console.log(`Indexed ${chunks.length} chunks to Qdrant`);
  } catch (err) {
    console.error("Error indexing document:", err);
  }
}

function chunkText(text: string, maxChars: number): string[] {
  const chunks: string[] = [];
  const paragraphs = text.split(/\n{2,}/);
  let current = "";

  for (const para of paragraphs) {
    if ((current + "\n\n" + para).length > maxChars && current.length > 0) {
      chunks.push(current.trim());
      current = para;
    } else {
      current = current ? current + "\n\n" + para : para;
    }
  }

  if (current.trim()) {
    chunks.push(current.trim());
  }

  return chunks;
}