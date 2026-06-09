import { createClient } from "@/lib/supabase/server";
import { FeeConfigForm } from "./fee-config-form";

export default async function FeeConfigPage() {
  const supabase = await createClient();

  const { data: settings } = await supabase
    .from("platform_settings")
    .select("key, value");

  const settingsMap: Record<string, string> = {};
  (settings ?? []).forEach((s) => { settingsMap[s.key] = s.value; });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Fee Configuration</h1>
      <FeeConfigForm settings={settingsMap} />
    </div>
  );
}
