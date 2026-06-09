import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

export async function GET() {
  const supabase = await createClient();
  
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (!user) {
    return NextResponse.json({ error: "No user session", authError });
  }

  // Try with anon (RLS)
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  // Try with admin client (bypass RLS)
  const adminClient = createAdminClient();
  const { data: adminProfile, error: adminError } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  return NextResponse.json({
    userId: user.id,
    userEmail: user.email,
    profile,
    profileError,
    adminProfile,
    adminError,
  });
}
