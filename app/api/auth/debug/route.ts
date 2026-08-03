import { NextResponse } from "next/server";

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || null;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || null;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || null;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || null;

  return NextResponse.json({
    supabaseUrl: !!supabaseUrl,
    anonKey: !!anonKey,
    serviceRoleKey: !!serviceRoleKey,
    appUrl: !!appUrl,
    env: process.env.NODE_ENV || null,
  });
}
