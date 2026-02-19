import { supabaseAdmin } from "@/lib/supabase";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { NextResponse } from "next/server";

export async function GET() {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  const userId = user?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    // Get all users with role "agent" and adminId matching current user
    // We store role and adminId in user_metadata
    const { data: { users }, error } = await supabaseAdmin.auth.admin.listUsers();

    if (error) throw error;

    const filtered = (users || []).filter(
      (u) => u.user_metadata?.role === "agent" && u.user_metadata?.adminId === userId
    );

    return NextResponse.json({ users: filtered });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 });
  }
}


export async function POST(req: Request) {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  const userId = user?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { email, name } = body;

  try {
    const { data: newUser, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: {
        full_name: name,
        role: "agent",
        adminId: userId,
      },
    });

    if (error) throw error;

    // Note: Supabase doesn't have a built-in invitation system like Clerk,
    // but the user will receive a confirmation email if email confirmations are enabled.
    // You can also use supabaseAdmin.auth.admin.inviteUserByEmail(email) for invitations.

    return NextResponse.json({ user: newUser });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to create user", err }, { status: 500 });
  }
}
