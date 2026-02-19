import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export async function POST(req: Request) {
  try {
    const supabase = createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    const userId = user?.id;
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Fetch chats from Supabase Chat table, ordered by creation date
    const { data: chats, error } = await supabaseAdmin
      .from("Chat")
      .select("chatId, lastMessage, companyName, createdAt")
      .eq("userId", userId)
      .order("createdAt", { ascending: false });

    if (error) {
      console.error("Error fetching chats:", error);
      return NextResponse.json({ error: "Failed to fetch chats" }, { status: 500 });
    }

    return NextResponse.json({ success: true, chats: chats || [] });
  } catch (error) {
    console.error("Error fetching chat IDs:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
