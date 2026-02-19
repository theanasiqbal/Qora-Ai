import { supabaseAdmin } from "@/lib/supabase";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const { data: tokens, error } = await supabaseAdmin
      .from("Token")
      .select("*");

    if (error) {
      throw error;
    }

    if (!tokens || tokens.length === 0) {
      return NextResponse.json({ token: null });
    }

    // Assuming you want the first token
    const token = tokens[0];

    return NextResponse.json({
      accessToken: token.accessToken,
      pageId: token.pageId,
      expiresAt: token.expiresAt,
    });
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: "Error fetching token.",
    });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { appName, pageId: string, accessToken } = body;

    const pageId = parseInt(string)

    const now = new Date();
    const expiresInSeconds = 60 * 24 * 60 * 60; // 60 days
    const expiresAt = new Date(now.getTime() + expiresInSeconds * 1000);

    // Upsert: try update first, if not found, insert
    const { data: existing } = await supabaseAdmin
      .from("Token")
      .select("pageId")
      .eq("pageId", pageId)
      .single();

    let token;
    if (existing) {
      const { data, error } = await supabaseAdmin
        .from("Token")
        .update({ appName, accessToken, expiresAt: expiresAt.toISOString() })
        .eq("pageId", pageId)
        .select()
        .single();
      if (error) throw error;
      token = data;
    } else {
      const { data, error } = await supabaseAdmin
        .from("Token")
        .insert({ appName, pageId, accessToken, expiresAt: expiresAt.toISOString() })
        .select()
        .single();
      if (error) throw error;
      token = data;
    }

    return NextResponse.json(
      { message: "Token saved", token },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error saving token:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
