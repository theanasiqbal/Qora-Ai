// app/api/facebook/post/route.ts
import { NextRequest, NextResponse } from "next/server";
import axios from "axios";
import { supabaseAdmin } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const { data: details, error } = await supabaseAdmin
    .from("Token")
    .select("*")
    .eq("appName", "facebook")
    .single();

  if (error) {
    console.error("Token fetch error:", error);
  }

  const pageAccessToken = details?.accessToken;
  const pageId = details?.pageId;

  const { message, feedId } = await req.json();

  try {
    // Post to Facebook
    const { data } = await axios.post(
      `https://graph.facebook.com/${pageId}/feed`,
      {
        message,
        access_token: pageAccessToken,
      }
    );

    return NextResponse.json({ success: true, postId: data.id });
  } catch (error: any) {
    console.error(
      "Facebook post error:",
      error.response?.data || error.message
    );
    return NextResponse.json(
      { error: "Facebook post failed" },
      { status: 500 }
    );
  }
}
