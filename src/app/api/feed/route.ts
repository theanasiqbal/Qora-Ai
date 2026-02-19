import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "";
    const search = searchParams.get("search") || "";

    let query = supabaseAdmin.from("Feed").select("*", { count: "exact" });

    // Filter by status if provided
    if (status) {
      query = query.eq("status", status);
    }

    // Add search logic
    if (search) {
      query = query.or(`name.ilike.%${search}%,email.ilike.%${search}%`);
    }

    // Order by createdAt desc
    query = query.order("createdAt", { ascending: false });

    const { data: feeds, count, error } = await query;

    if (error) {
      throw error;
    }

    return NextResponse.json({
      success: true,
      time: new Date().toISOString(),
      message: "Fetched feeds successfully",
      total_feeds: count || 0,
      feeds: feeds || [],
    });
  } catch (error) {
    console.error("Fetch Feed Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}


export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { userId, content, prompt, scheduledOn, campaign } = body;
    if (!userId || !content || !prompt) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    let parsedDate: string | undefined;
    if (scheduledOn) {
      const date = new Date(scheduledOn);
      if (isNaN(date.getTime())) {
        return NextResponse.json({ error: "Invalid date format" }, { status: 400 });
      }
      parsedDate = date.toISOString();
    }

    // Build data object conditionally
    const data: any = {
      userId,
      content,
      prompt,
      campaign,
    };

    if (parsedDate) {
      data.scheduledOn = parsedDate;
    }

    const { data: feed, error } = await supabaseAdmin
      .from("Feed")
      .insert(data)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return NextResponse.json(
      { message: "Feed created successfully", feed },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating feed:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
