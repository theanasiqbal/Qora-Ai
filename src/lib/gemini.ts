import { google } from "@ai-sdk/google";
import { GoogleGenerativeAI } from "@google/generative-ai";

// LLM model for chat streaming (stable model)
export const geminiModel = google("gemini-3.0-flash");

// Embedding client for vector operations
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GENERATIVE_AI_API_KEY!);

export async function generateEmbedding(text: string): Promise<number[]> {
    // Use text-embedding-004 model (stable)
    const model = genAI.getGenerativeModel({ model: "models/text-embedding-004" });
    const result = await model.embedContent(text);
    return result.embedding.values;
}

export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
    const model = genAI.getGenerativeModel({ model: "models/text-embedding-004" });
    const results = await Promise.all(
        texts.map((text) => model.embedContent(text))
    );
    return results.map((r) => r.embedding.values);
}

export async function parsePDF(buffer: Buffer): Promise<string> {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const result = await model.generateContent([
        {
            inlineData: {
                data: buffer.toString("base64"),
                mimeType: "application/pdf",
            },
        },
        "Extract all text from this PDF document verbatim. Do not summarize.",
    ]);
    return result.response.text();
}
