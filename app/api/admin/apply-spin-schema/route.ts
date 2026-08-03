import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { Client } from "pg";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: Request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const authorization = request.headers.get("authorization");
  const accessToken = authorization?.replace(/^Bearer\s+/i, "");

  if (!supabaseUrl || !serviceRoleKey || !accessToken) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey);
  const { data: userData, error: userError } = await adminClient.auth.getUser(accessToken);
  if (userError || !userData.user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { data: profile } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", userData.user.id)
    .maybeSingle();
  if (profile?.role !== "admin") {
    return NextResponse.json({ error: "Only administrators can apply database migrations." }, { status: 403 });
  }
  const migrationsPath = path.resolve(process.cwd(), "migrations/20260803_spin_wheel.sql");

  if (!fs.existsSync(migrationsPath)) {
    return NextResponse.json({ error: "Migration file not found: migrations/20260803_spin_wheel.sql" }, { status: 500 });
  }

  const sql = fs.readFileSync(migrationsPath, { encoding: "utf8" });

  // Prefer DATABASE_URL, fallback to SUPABASE_DB_URL
  const connectionString = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL || null;
  if (!connectionString) {
    return NextResponse.json({ error: "Database connection is not configured. Add DATABASE_URL (or SUPABASE_DB_URL) to the server environment, then retry." }, { status: 500 });
  }

  const client = new Client({ connectionString });
  try {
    await client.connect();
    // Execute entire SQL file. Many migration files contain multiple statements.
    await client.query(sql);
    return NextResponse.json({ success: true, message: "Spin wheel schema applied." });
  } catch (err: any) {
    console.error("Apply spin schema error:", err);
    return NextResponse.json({ error: String(err?.message || err) }, { status: 500 });
  } finally {
    try {
      await client.end();
    } catch {}
  }
}
