import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function PATCH(req: NextRequest, { params }: { params: { campaignId: string } }) {
  const { campaignId } = params;

  if (!campaignId) {
    return NextResponse.json({ error: "Missing campaignId in params" }, { status: 400 });
  }

  try {
    const { data: unassignedLeads, error: fetchError } = await supabaseAdmin
      .from("Lead")
      .select("*")
      .eq("type", "salesforce")
      .eq("campaignAssigned", false);

    if (fetchError) {
      throw fetchError;
    }

    if (!unassignedLeads || unassignedLeads.length === 0) {
      return NextResponse.json({
        success: true,
        message: "No unassigned salesforce leads found.",
      });
    }

    // Update all unassigned leads with the campaign ID
    const leadIds = unassignedLeads.map((lead) => lead.id);
    const { data: updatedLeads, error: updateError } = await supabaseAdmin
      .from("Lead")
      .update({
        campaignId,
        campaignAssigned: true,
      })
      .in("id", leadIds)
      .select();

    if (updateError) {
      throw updateError;
    }

    console.log(`Updated ${(updatedLeads || []).length} leads with campaign ID ${campaignId}`);

    return NextResponse.json({
      success: true,
      message: `Assigned campaign to ${(updatedLeads || []).length} salesforce leads.`,
      updatedLeads,
    });
  } catch (error) {
    console.error("Error assigning campaign:", error);
    return NextResponse.json(
      { error: "Failed to assign campaign to leads" },
      { status: 500 }
    );
  }
}
