import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

// POST /api/seed-admin
// ⚠️ ลบ route นี้ออกหลัง seed เสร็จ
export async function POST() {
  const adminClient = createAdminClient();

  const email = "admin2@dcore.com";
  const password = "Admin123!";

  // Create user in Supabase Auth
  const { data: authData, error: authError } =
    await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

  if (authError) {
    return NextResponse.json({ error: authError.message }, { status: 400 });
  }

  // Set role = admin in profiles
  const { error: profileError } = await adminClient
    .from("profiles")
    .upsert({
      id: authData.user.id,
      email,
      username: "admin",
      role: "admin",
      kyc_status: "none",
    });

  if (profileError) {
    return NextResponse.json({ error: profileError.message }, { status: 400 });
  }

  return NextResponse.json({
    message: "Admin created successfully",
    email,
    password,
  });
}
