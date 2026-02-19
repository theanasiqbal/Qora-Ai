import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET(req: Request, { params }: { params: { leadId: string } }) {
  try {
    const { leadId } = params;

    const { data: lead, error } = await supabaseAdmin
      .from("Lead")
      .select("*")
      .eq("id", leadId)
      .single();

    if (error || !lead) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
    }

    return NextResponse.json({ lead });
  } catch (error) {
    console.error('Error fetching lead:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: { leadId: string } }) {
  try {
    const { leadId } = params;
    const body = await req.json();

    if (!leadId) {
      return NextResponse.json({ error: 'leadId is required' }, { status: 400 });
    }

    const { data: existingLead } = await supabaseAdmin
      .from("Lead")
      .select("id")
      .eq("id", leadId)
      .single();

    if (!existingLead) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
    }

    const { data: updatedLead, error } = await supabaseAdmin
      .from("Lead")
      .update({
        name: body.name,
        status: body.status,
        email: body.email,
        notes: body.notes,
        assignedAgentId: body.assignedAgentId
      })
      .eq("id", leadId)
      .select()
      .single();

    if (error) {
      throw error;
    }

    // Return the updated lead data
    return NextResponse.json({ lead: updatedLead });
  } catch (error) {
    console.error('Error updating lead:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
