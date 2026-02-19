import { supabaseAdmin } from "./supabase";

const BUCKET_NAME = "qora-ai";

export async function uploadFile(fileBuffer: Buffer, fileName: string, folder?: string) {
    const filePath = folder ? `${folder}/${fileName}` : fileName;

    const { data, error } = await supabaseAdmin.storage
        .from(BUCKET_NAME)
        .upload(filePath, fileBuffer, {
            upsert: true,
            contentType: getContentType(fileName),
        });

    if (error) {
        throw new Error(`Upload failed: ${error.message}`);
    }

    const { data: urlData } = supabaseAdmin.storage
        .from(BUCKET_NAME)
        .getPublicUrl(filePath);

    return urlData.publicUrl;
}

export async function listPDFFiles(prefix: string) {
    const pdfFiles: { name: string; url: string }[] = [];

    const { data: files, error } = await supabaseAdmin.storage
        .from(BUCKET_NAME)
        .list(prefix, { limit: 1000 });

    if (error) {
        throw new Error(`List failed: ${error.message}`);
    }

    for (const file of files || []) {
        if (file.name.toLowerCase().endsWith(".pdf")) {
            const fullPath = `${prefix}/${file.name}`;
            const { data: urlData } = supabaseAdmin.storage
                .from(BUCKET_NAME)
                .getPublicUrl(fullPath);

            pdfFiles.push({ name: fullPath, url: urlData.publicUrl });
        }
    }

    return pdfFiles;
}

export async function downloadFileToBuffer(filePath: string): Promise<Buffer> {
    const { data, error } = await supabaseAdmin.storage
        .from(BUCKET_NAME)
        .download(filePath);

    if (error) {
        throw new Error(`Download failed: ${error.message}`);
    }

    const arrayBuffer = await data.arrayBuffer();
    return Buffer.from(arrayBuffer);
}

function getContentType(fileName: string): string {
    const ext = fileName.split(".").pop()?.toLowerCase();
    const mimeTypes: Record<string, string> = {
        pdf: "application/pdf",
        png: "image/png",
        jpg: "image/jpeg",
        jpeg: "image/jpeg",
        gif: "image/gif",
        webp: "image/webp",
        svg: "image/svg+xml",
        csv: "text/csv",
        txt: "text/plain",
        json: "application/json",
    };
    return mimeTypes[ext || ""] || "application/octet-stream";
}
