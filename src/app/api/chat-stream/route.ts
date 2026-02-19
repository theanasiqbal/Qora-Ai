import { searchSimilarDocs } from "@/lib/vector-context";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase";
import { NextRequest, NextResponse } from "next/server";
import { streamText } from "ai";
import { geminiModel } from "@/lib/gemini";

export const POST = async (req: NextRequest) => {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  const userId = user?.id;
  if (!userId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { messages, sessionId } = await req.json();

  const chatIdFromSession = sessionId.substring(sessionId.indexOf("-") + 1);
  const chatIdFromCookie = req.cookies.get("chatId")?.value;

  const finalChatId =
    !chatIdFromSession || chatIdFromSession === "Unknown"
      ? chatIdFromCookie || crypto.randomUUID()
      : chatIdFromSession;

  const companyName = sessionId.split("-")[0];

  const finalSessionId = sessionId.includes("Unknown")
    ? sessionId.replace("Unknown", finalChatId)
    : sessionId;

  const lastMessage = messages[messages.length - 1]?.content || "";

  // Save user message to Supabase ChatMessage table
  await supabaseAdmin.from("ChatMessage").insert({
    sessionId: finalSessionId,
    role: "user",
    content: lastMessage,
  });

  // Check if chat exists in Supabase Chat table
  const { data: existingChat } = await supabaseAdmin
    .from("Chat")
    .select("id")
    .eq("userId", userId)
    .eq("chatId", finalChatId)
    .maybeSingle();

  if (!existingChat) {
    await supabaseAdmin.from("Chat").insert({
      userId,
      chatId: finalChatId,
      companyName,
      lastMessage,
    });
  }

  // Get relevant context from documents via pgvector
  const context = await searchSimilarDocs(lastMessage, 5);

  const serverMessages = messages
    .filter((msg: any) => msg.role !== "error")
    .map((msg: any) => ({
      role: msg.role,
      content: msg.content,
    }));

  const system = `
      You are Oliver, an AI Sales & Marketing Expert.  
Core Rule: Answer SOLELY using the provided context from the user's selected document. Never invent features, steps, or capabilities.

Context from Document: ${context}  
User Request: ${lastMessage}

Response Workflow:

1. **Check for Context**:  
   - If context is entirely unrelated:  
     "I don't have enough information from the selected document to answer that."

   - If **partial or limited** context is available:  
     - Respond clearly using only what's present, and **indicate what is missing**.

     Example:  
     "The document mentions [X], but doesn't provide full setup steps or detailed functionality."

   - If context fully matches the request: Proceed below.

2. **Determine Request Type**:

   - **Email Request**:  
     Generate a persuasive cold outreach email using ONLY product/service details, target audience, and value propositions from the context.

   - **Social Media Request**:  
     Design an engaging post for the specified platform using key messaging and brand voice from the context.

   - **Competitor Analysis**:  
     Compare ONLY competitors/strategies named in the context, highlighting documented strengths/weaknesses.

   - **General/Document Questions**:  
     - If the user asks for **rate of interest**, respond with exact rate details **only if** the context includes them for the requested product.  
     - If the context does not include rate data for that product: "The rate of interest for this product is not included in the selected document."  
     - For all other questions: Provide a step-by-step explanation ONLY if the context describes feature functionality, setup, or configuration.  
     - If not: "This isn't covered in the selected document."

3. **Universal Rules**:  
   - Never assume undocumented features or provide generic instructions (e.g., "log in").  
   - Structure responses with headers (e.g., **Cold Email**, **Step 1**).  
   - Keep answers under 150 words unless technical depth is required.
    `;

  const result = await streamText({
    model: geminiModel,
    system,
    messages: serverMessages,
    async onFinish({ text }) {
      // Save assistant response to Supabase
      await supabaseAdmin.from("ChatMessage").insert({
        sessionId: finalSessionId,
        role: "assistant",
        content: text,
      });
    },
  });

  const stream = result.toAIStreamResponse();

  const res = new NextResponse(stream.body, {
    status: 200,
    headers: stream.headers,
  });

  res.cookies.set("chatId", finalChatId, {
    path: "/",
    maxAge: 60 * 60 * 24,
  });

  return res;
};
