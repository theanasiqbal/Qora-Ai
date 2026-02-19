import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

interface Params {
  params: { feedId: string };
}

export async function GET(req: Request, { params }: Params) {
  const { feedId } = params;

  if (!feedId) {
    return NextResponse.json({ error: "Missing feedId" }, { status: 400 });
  }

  try {
    const { data: feed, error } = await supabaseAdmin
      .from("Feed")
      .select("*")
      .eq("id", feedId)
      .single();

    if (error || !feed) {
      return NextResponse.json({ error: "Feed not found" }, { status: 404 });
    }

    return NextResponse.json(feed);
  } catch (error) {
    console.error("Fetch Feed Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: Params) {
  const { feedId } = params;

  if (!feedId) {
    return NextResponse.json({ error: 'Missing feedId' }, { status: 400 });
  }

  try {
    const body = await req.json();
    const { scheduledOn } = body;

    if (!scheduledOn) {
      return NextResponse.json({ error: 'Missing scheduledOn field' }, { status: 400 });
    }

    const parsedDate = new Date(scheduledOn);
    if (isNaN(parsedDate.getTime())) {
      return NextResponse.json({ error: 'Invalid date format' }, { status: 400 });
    }

    const { data: updatedFeed, error } = await supabaseAdmin
      .from("Feed")
      .update({ scheduledOn: parsedDate.toISOString() })
      .eq("id", feedId)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return NextResponse.json(updatedFeed);
  } catch (error) {
    console.error('Update Feed Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
