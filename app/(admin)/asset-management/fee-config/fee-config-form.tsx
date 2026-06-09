"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { updateSettings } from "@/lib/actions/settings";

const fields = [
  { key: "platform_fee_pct", label: "Platform Fee %", type: "number", placeholder: "5.00" },
  { key: "escrow_wallet_erc20", label: "Escrow — ERC20 Mainnet", type: "text", placeholder: "0x..." },
  { key: "escrow_wallet_trc20", label: "Escrow — TRC20 Mainnet", type: "text", placeholder: "T..." },
  { key: "escrow_wallet_erc20_testnet", label: "Escrow — ERC20 Testnet", type: "text", placeholder: "0x..." },
  { key: "escrow_wallet_trc20_testnet", label: "Escrow — TRC20 Testnet", type: "text", placeholder: "T..." },
];

export function FeeConfigForm({ settings }: { settings: Record<string, string> }) {
  const [values, setValues] = useState(settings);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    const entries = fields.map((f) => ({ key: f.key, value: values[f.key] ?? "" }));
    const result = await updateSettings(entries);
    setLoading(false);
    if (result.error) {
      setMessage(result.error);
    } else {
      setMessage("Settings saved successfully");
      setEditing(false);
    }
  }

  return (
    <Card className="max-w-lg">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Configuration</CardTitle>
        {!editing && (
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}>Edit</Button>
        )}
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {fields.map((field) => (
            <div key={field.key} className="space-y-2">
              <Label htmlFor={field.key}>{field.label}</Label>
              <Input
                id={field.key}
                type={field.type}
                step={field.type === "number" ? "0.01" : undefined}
                min={field.type === "number" ? "0" : undefined}
                max={field.type === "number" ? "100" : undefined}
                placeholder={field.placeholder}
                value={values[field.key] ?? ""}
                onChange={(e) => setValues({ ...values, [field.key]: e.target.value })}
                disabled={!editing}
              />
            </div>
          ))}
          {message && (
            <p className={`text-sm ${message.includes("error") || message.includes("Error") ? "text-destructive" : "text-primary"}`}>{message}</p>
          )}
          {editing && (
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => { setEditing(false); setValues(settings); setMessage(""); }}>Cancel</Button>
              <Button type="submit" disabled={loading}>{loading ? "Saving..." : "Save Settings"}</Button>
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
