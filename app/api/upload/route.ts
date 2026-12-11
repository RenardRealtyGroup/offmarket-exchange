import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { getUser, hasAccess } from "@/lib/auth";

// Direct-to-Vercel-Blob photo uploads for listings (bypasses the 4.5 MB request limit).
export async function POST(request: Request) {
  const body = (await request.json()) as HandleUploadBody;
  try {
    const json = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => {
        const u = await getUser();
        if (!hasAccess(u)) throw new Error("Members only");
        return { allowedContentTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"], maximumSizeInBytes: 15 * 1024 * 1024, addRandomSuffix: true };
      },
      onUploadCompleted: async () => {},
    });
    return NextResponse.json(json);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
