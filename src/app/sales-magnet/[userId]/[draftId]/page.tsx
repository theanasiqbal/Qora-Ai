import { Suspense } from "react";
import dynamic from "next/dynamic";
import { supabaseAdmin } from "@/lib/supabase";

const SalesMagnetComponent = dynamic(
  () => import("@/components/sales-magnet"),
  {
    suspense: true,
  }
);

const SalesMagnetPage = async ({
  params,
}: {
  params: { userId?: string; draftId?: string };
}) => {
  const { userId, draftId } = params;
  if (!userId || !draftId) {
    return <div>Invalid or missing route parameters.</div>;
  }

  if (draftId) {
    // Increment impressions — fetch current value first
    const { data: feed } = await supabaseAdmin
      .from("Feed")
      .select("impressions")
      .eq("id", draftId)
      .single();

    if (feed) {
      await supabaseAdmin
        .from("Feed")
        .update({ impressions: (feed.impressions || 0) + 1 })
        .eq("id", draftId);
    }
  }
  return (
    <Suspense fallback={<div>Loading Sales Magnet...</div>}>
      <SalesMagnetComponent userId={userId} feedId={draftId} />
    </Suspense>
  );
};

export default SalesMagnetPage;
