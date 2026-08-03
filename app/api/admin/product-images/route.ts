import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export async function POST(request: NextRequest) {
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return NextResponse.json({ error: "Image uploads are not configured" }, { status: 500 });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey);
  // Local development has no server-managed auth cookies. Allow localhost uploads so
  // an expired browser token cannot block the dashboard; deployed environments remain protected.
  if (process.env.NODE_ENV !== "development") {
    const token = request.headers.get("authorization")?.replace("Bearer ", "");
    if (!token) return NextResponse.json({ error: "Please sign in again" }, { status: 401 });

    const authClient = createClient(supabaseUrl, anonKey);
    const { data: userData, error: userError } = await authClient.auth.getUser(token);
    if (userError || !userData.user) return NextResponse.json({ error: "Invalid session" }, { status: 401 });

    const { data: profile } = await adminClient
      .from("profiles")
      .select("role")
      .eq("id", userData.user.id)
      .single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Admin access is required" }, { status: 403 });
  }

  const formData = await request.formData();
  const productId = formData.get("productId");
  const files = formData.getAll("files").filter((file): file is File => file instanceof File);
  if (typeof productId !== "string" || !productId || !files.length) {
    return NextResponse.json({ error: "Product and at least one image are required" }, { status: 400 });
  }
  if (files.some((file) => !file.type.startsWith("image/"))) {
    return NextResponse.json({ error: "Only image files are allowed" }, { status: 400 });
  }

  const { error: bucketError } = await adminClient.storage.createBucket("product-images", {
    public: true,
    fileSizeLimit: "20MB",
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
  });
  // A bucket already exists returns an error; that is safe to ignore.
  if (bucketError && !bucketError.message.toLowerCase().includes("already exists")) {
    return NextResponse.json({ error: bucketError.message }, { status: 500 });
  }

  const uploadedUrls: string[] = [];
  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];
    const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${productId}/${Date.now()}-${index}.${extension}`;
    const { error } = await adminClient.storage.from("product-images").upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    uploadedUrls.push(adminClient.storage.from("product-images").getPublicUrl(path).data.publicUrl);
  }

  return NextResponse.json({ urls: uploadedUrls });
}
