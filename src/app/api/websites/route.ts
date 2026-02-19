import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase";
import { indexDocument } from "@/lib/vector-context";

export async function GET() {
  try {
    const supabase = createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    const userId = user?.id;

    if (!userId) {
      return NextResponse.json(
        { error: "User not authenticated" },
        { status: 401 }
      );
    }

    // Fetch websites from Supabase Website table
    const { data: websites, error } = await supabaseAdmin
      .from("Website")
      .select("url")
      .eq("userId", userId);

    if (error) {
      console.error("Error fetching websites:", error);
      return NextResponse.json(
        { error: "Failed to fetch websites" },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { websites: (websites || []).map((w: any) => w.url) },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching websites:", error);
    return NextResponse.json(
      { error: "Failed to fetch websites" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const supabase = createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    const userId = user?.id;

    if (!userId) {
      return NextResponse.json(
        { error: "User not authenticated" },
        { status: 401 }
      );
    }

    const data = await req.formData();
    const newWebsitesString = data.get("websites") as string;

    // Get existing websites from Supabase
    const { data: existingRows } = await supabaseAdmin
      .from("Website")
      .select("url")
      .eq("userId", userId);

    const existingUrls = new Set((existingRows || []).map((r: any) => r.url));

    const newWebsites = newWebsitesString
      .split(",")
      .map((site) => site.trim())
      .filter(Boolean);

    const websitesToAdd = newWebsites.filter((site) => !existingUrls.has(site));
    const incompatibleWebsites: string[] = [];

    if (websitesToAdd.length > 0) {
      await Promise.all(
        websitesToAdd.map(async (website) => {
          const decodedWebsite = decodeURIComponent(website);

          try {
            // Fetch website HTML content
            const response = await fetch(decodedWebsite);
            if (!response.ok) {
              throw new Error(`Failed to fetch ${decodedWebsite}: ${response.status}`);
            }
            const html = await response.text();

            // Strip HTML tags, keep text content
            const textContent = html
              .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
              .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
              .replace(/<[^>]+>/g, " ")
              .replace(/\s+/g, " ")
              .trim();

            if (textContent.length > 0) {
              // Index the content into Document table with embeddings
              await indexDocument(textContent, {
                source: decodedWebsite,
                type: "website",
                userId,
              });
            }

            // Track the website in Website table
            await supabaseAdmin.from("Website").insert({
              userId,
              url: decodedWebsite,
            });

            console.log(`✅ Successfully indexed and added: ${decodedWebsite}`);
          } catch (err: any) {
            console.error(
              `❌ Failed to index ${decodedWebsite}`,
              err?.message || err
            );
            incompatibleWebsites.push(decodedWebsite);
          }
        })
      );
    }

    return NextResponse.json({
      message: "Website processing complete",
      incompatibleWebsites,
    });
  } catch (error) {
    console.error("Error saving websites:", error);
    return NextResponse.json(
      { error: "Website saving failed!" },
      { status: 500 }
    );
  }
}
