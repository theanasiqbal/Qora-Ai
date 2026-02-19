import { QdrantClient } from "@qdrant/js-client-rest";

const url = process.env.QDRANT_URL;
const key = process.env.QDRANT_API_KEY;

if (!url || !key) {
    throw new Error("Missing QDRANT_URL or QDRANT_API_KEY");
}

export const qdrant = new QdrantClient({ url, apiKey: key });

export const COLLECTION_NAME = "qora_documents";

export async function ensureCollection() {
    const result = await qdrant.getCollections();
    const exists = result.collections.some((c) => c.name === COLLECTION_NAME);

    if (!exists) {
        await qdrant.createCollection(COLLECTION_NAME, {
            vectors: {
                size: 768, // text-embedding-004 dimension
                distance: "Cosine",
            },
        });
        console.log(`Created Qdrant collection: ${COLLECTION_NAME}`);
    }
}
