
import { supabaseAdmin } from "@/lib/supabase";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ error: "Missing userId" }, { status: 400 });
    }

    // Find user in the database
    const { data: user, error } = await supabaseAdmin
      .from("User")
      .select("*")
      .eq("userId", userId)
      .single();

    if (error || !user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json(user);
  } catch (error) {
    console.error("Fetch User Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { userId, name, email, location, type, website, sources, profileUrl } = await req.json();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }


    // Ensure all required fields are present
    if (!name || !email) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Check if the user already exists
    const { data: existingUser } = await supabaseAdmin
      .from("User")
      .select("id")
      .eq("userId", userId)
      .single();

    if (existingUser) {
      return NextResponse.json({ error: "User already onboarded" }, { status: 400 });
    }

    // Save user data in the database
    const { data: newUser, error } = await supabaseAdmin
      .from("User")
      .insert({
        userId,
        name,
        email,
        location,
        type,
        website,
        sources: sources || [],
        subscriptionStatus: "trial",
        profileUrl,
      })
      .select()
      .single();

    if (error) {
      throw error;
    }

    return NextResponse.json({ message: "User onboarded successfully", user: newUser });
  } catch (error) {
    console.error("Onboarding Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}


export async function PATCH(req: Request) {
  try {
    const { userId, ...updateData } = await req.json();

    if (!userId) {
      return NextResponse.json({ error: "Missing userId" }, { status: 400 });
    }

    // Check if user exists
    const { data: existingUser } = await supabaseAdmin
      .from("User")
      .select("id")
      .eq("userId", userId)
      .single();

    if (!existingUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Update user details
    const { data: updatedUser, error } = await supabaseAdmin
      .from("User")
      .update(updateData)
      .eq("userId", userId)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return NextResponse.json({ message: "User updated successfully", user: updatedUser });
  } catch (error) {
    console.error("Update User Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}