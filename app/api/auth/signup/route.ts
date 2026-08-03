import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

export async function POST(request: Request) {
  if (!supabaseUrl) {
    return NextResponse.json({ error: "Supabase URL is not configured (NEXT_PUBLIC_SUPABASE_URL)." }, { status: 500 });
  }

  try {
    const { email, password, fullName } = await request.json();
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const normalizedFullName = String(fullName || "").trim();

    if (!normalizedEmail || !password || !normalizedFullName) {
      return NextResponse.json({ error: "Name, email and password are required." }, { status: 400 });
    }
    if (typeof password !== "string" || password.length < 6) {
      return NextResponse.json({ error: "Password must contain at least 6 characters." }, { status: 400 });
    }

    // If service role key is available, use admin.createUser to create and confirm user immediately.
    if (serviceRoleKey) {
      const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } });

      try {
            const { error } = await admin.auth.admin.createUser({
              email: normalizedEmail,
              password,
              email_confirm: true,
              user_metadata: { full_name: normalizedFullName, role: "customer" },
            });
            if (error) {
              const message = String(error.message || error);
              const payload: any = { error: message };
              if (process.env.NODE_ENV !== 'production') payload.errorObject = error;
              if (message.toLowerCase().includes("already registered") || message.toLowerCase().includes("duplicate") || message.toLowerCase().includes("user already exists")) {
                return NextResponse.json({ ...payload, friendly: "Email is already registered. Please sign in." }, { status: 409 });
              }
              console.error("Signup admin.createUser error:", message, error);
              return NextResponse.json(payload, { status: 400 });
            }

        return NextResponse.json({ success: true });
      } catch (err: any) {
        console.error("Unexpected error in admin.createUser:", err);
            const payload: any = { error: String(err?.message || err) };
            if (process.env.NODE_ENV !== 'production') payload.errorObject = err;
            return NextResponse.json(payload, { status: 500 });
      }
    }

    // Fallback: if service role key is not configured, try server-side signUp using ANON key.
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
    if (!anonKey) {
      return NextResponse.json({ error: "SUPABASE service role key not set. Set SUPABASE_SERVICE_ROLE_KEY in environment to enable immediate signups, or set NEXT_PUBLIC_SUPABASE_ANON_KEY for standard signups." }, { status: 500 });
    }

    try {
      const client = createClient(supabaseUrl, anonKey, { auth: { autoRefreshToken: false, persistSession: false } });
      const { data, error } = await client.auth.signUp({
        email: normalizedEmail,
        password,
        options: { data: { full_name: normalizedFullName, role: "customer" }, emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL || ""}/account` },
      } as any);

      if (error) {
        const message = String(error.message || error);
        if (message.toLowerCase().includes("already registered") || message.toLowerCase().includes("duplicate") || message.toLowerCase().includes("user already exists")) {
          return NextResponse.json({ error: "Email is already registered. Please sign in." }, { status: 409 });
        }
        console.error("Signup (anon) error:", message);
        return NextResponse.json({ error: message }, { status: 400 });
      }

      // If signUp returns user data but requires confirmation, inform client to check email.
      return NextResponse.json({ success: true, requiresConfirmation: !!data?.user && !(data as any).user?.confirmed_at });
    } catch (err: any) {
      console.error("Unexpected signup fallback error:", err);
      return NextResponse.json({ error: String(err?.message || err) }, { status: 500 });
    }
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Unable to create account." }, { status: 500 });
  }
}
