import { ChatWrapper } from "@/components/ChatWrapper";
import { supabaseAdmin } from "@/lib/supabase";
import { indexDocument } from "@/lib/vector-context";
import { parsePDF } from "@/lib/gemini";
import { cookies } from "next/headers";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { downloadFileToBuffer, listPDFFiles } from "@/lib/storage";

interface PageProps {
  params: { url: string | string[] | undefined };
}

const Page = async ({ params }: PageProps) => {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  let companyName = user?.id;

  async function processAllFiles() {
    const prefix = `${companyName}`;

    try {
      const files = await listPDFFiles(prefix);
      for (const { name, url } of files) {
        // Check if file is already indexed in Supabase
        const { data: existing } = await supabaseAdmin
          .from("IndexedFile")
          .select("id")
          .eq("userId", companyName || "Unknown")
          .eq("fileName", name)
          .maybeSingle();

        if (existing) {
          console.log(`⏩ File exists in Supabase, but forcing re-index for Qdrant: ${name}`);
          // continue; 
        }

        // Download file to buffer
        const fileBuffer = await downloadFileToBuffer(name);

        // Read the PDF and extract text using Gemini
        let textContent = "";
        try {
          console.log(`Parsing PDF with Gemini: ${name}`);
          textContent = await parsePDF(fileBuffer);
        } catch (pdfErr) {
          console.error(`❌ Error parsing PDF ${name}:`, pdfErr);
          textContent = `PDF file: ${name}`;
        }

        // Index the extracted text into Qdrant via vector-context
        if (textContent.trim().length > 0) {
          await indexDocument(textContent, {
            source: name,
            type: "pdf",
            userId: companyName,
          });
        }

        // Track the file as indexed
        await supabaseAdmin.from("IndexedFile").insert({
          userId: companyName || "Unknown",
          fileName: name,
        });

        console.log(`✅ Indexed (pdf): ${name}`);
      }
    } catch (err) {
      console.error("❌ Error processing files:", err);
    }
  }

  await processAllFiles();

  let chatId = cookies().get("chatId")?.value || "Unknown";
  const sessionId = `${companyName}-${chatId}`.replace(/\//g, "");
  const initialMessages: any[] = [];

  return (
    <ChatWrapper sessionId={sessionId} initialMessages={initialMessages} />
  );
};

export default Page;
