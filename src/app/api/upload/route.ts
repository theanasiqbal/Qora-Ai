import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs";
import { cookies } from "next/headers";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { uploadFile } from "@/lib/storage";

export async function POST(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const documents = searchParams.get("documents");
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (documents) {
    try {
      const data = await req.formData();
      const files = data.getAll("files") as File[];

      const uploadedUrls = await Promise.all(
        files.map(async (file) => {
          const bytes = await file.arrayBuffer();
          const buffer = Buffer.from(bytes);
          const url = await uploadFile(buffer, file.name, `${user?.id}`);
          return url;
        })
      );

      return NextResponse.json(
        { message: "Files uploaded successfully!", urls: uploadedUrls },
        { status: 200 }
      );
    } catch (error) {
      console.error("Upload error:", error);
      return NextResponse.json({ error: "Upload failed" }, { status: 500 });
    }
  } else {
    try {
      const data = await req.formData();
      const newWebsitesString = data.get("websites") as string;

      return NextResponse.json(
        { message: "Websites saved successfully!" },
        { status: 200 }
      );
    } catch (error) {
      return NextResponse.json(
        { error: "Website saving failed!" },
        { status: 500 }
      );
    }
  }
}
