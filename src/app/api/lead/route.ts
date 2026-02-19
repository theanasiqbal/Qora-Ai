import { supabaseAdmin } from "@/lib/supabase";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const status = searchParams.get("status") || "";
    const search = searchParams.get("search") || "";
    const feedId = searchParams.get("feedId") || "";

    let query = supabaseAdmin.from("Lead").select("*");

    // Filter by status if provided
    if (status) {
      query = query.eq("status", status);
    }

    // Add search logic
    if (search) {
      query = query.ilike("name", `%${search}%`);
    }

    if (feedId) {
      query = query.eq("feedId", feedId);
    }

    const { data: leads, error } = await query;

    if (error) {
      throw error;
    }

    // Ensure consistent response with 'total_leads' and 'leads'
    return NextResponse.json({
      success: true,
      time: new Date().toISOString(),
      message: "Fetched leads successfully",
      total_feeds: (leads || []).length,
      feeds: leads || [],
      page,
      limit,
    });
  } catch (error) {
    console.error("Fetch Feed Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json(); // Parse JSON body
    const { userId, feedId, name, email } = body;

    if (!name || !email) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Create a new lead
    const { data: lead, error } = await supabaseAdmin
      .from("Lead")
      .insert({
        userId,
        feedId,
        name,
        email,
        status: "Pending",
      })
      .select()
      .single();

    if (error) {
      throw error;
    }

    // Increment leads count on the feed
    // Supabase doesn't have increment, so we need to fetch and update
    const { data: feed } = await supabaseAdmin
      .from("Feed")
      .select("leads")
      .eq("id", feedId)
      .single();

    if (feed) {
      await supabaseAdmin
        .from("Feed")
        .update({ leads: (feed.leads || 0) + 1 })
        .eq("id", feedId);
    }

    return NextResponse.json(
      { message: "Lead created successfully", lead },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating lead:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
