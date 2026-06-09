import { createClient } from "@/lib/supabase/server";
import { KycTable } from "./kyc-table";

export default async function KycReviewPage() {
  const supabase = await createClient();

  const { data: submissions } = await supabase
    .from("kyc_submissions")
    .select("*")
    .order("created_at", { ascending: false });

  // Get profiles for all user_ids
  const userIds = (submissions ?? []).map((s) => s.user_id);
  const { data: profiles } = userIds.length > 0
    ? await supabase.from("profiles").select("id, username, email").in("id", userIds)
    : { data: [] };

  const profileMap = Object.fromEntries((profiles ?? []).map((p) => [p.id, p]));

  const mapped = (submissions ?? []).map((s) => ({
    ...s,
    profile: profileMap[s.user_id] ?? null,
  }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">KYC Review</h1>
      <KycTable submissions={mapped} />
    </div>
  );
}
