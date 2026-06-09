"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { toggleBanUser } from "@/lib/actions/users";
import { incrementRiskFlag, clearRiskFlag } from "@/lib/actions/user-flag";

export function UserActions({ userId, isBanned, riskFlag }: { userId: string; isBanned: boolean; riskFlag: number }) {
  const [loading, setLoading] = useState("");
  const [confirmAction, setConfirmAction] = useState<"ban" | "unban" | "addRisk" | "clearRisk" | null>(null);

  async function handleConfirm() {
    if (!confirmAction) return;
    setLoading(confirmAction);
    setConfirmAction(null);

    if (confirmAction === "ban" || confirmAction === "unban") {
      const result = await toggleBanUser(userId, confirmAction === "ban");
      if (result.error) alert(result.error);
    } else if (confirmAction === "addRisk") {
      const result = await incrementRiskFlag(userId);
      if (result.error) alert(result.error);
    } else if (confirmAction === "clearRisk") {
      const result = await clearRiskFlag(userId);
      if (result.error) alert(result.error);
    }
    setLoading("");
  }

  const confirmMessages: Record<string, string> = {
    ban: "Are you sure you want to ban this user?",
    unban: "Are you sure you want to unban this user?",
    addRisk: `This will increment risk flag to ${riskFlag + 1}. If it reaches 3, user will be auto-banned.`,
    clearRisk: "This will reset risk flag to 0.",
  };

  return (
    <>
      <div className="flex gap-2 justify-end">
        <Button variant={isBanned ? "default" : "destructive"} onClick={() => setConfirmAction(isBanned ? "unban" : "ban")} disabled={!!loading}>
          {loading === "ban" || loading === "unban" ? "..." : isBanned ? "Unban" : "Ban"}
        </Button>
        <Button variant="outline" onClick={() => setConfirmAction("addRisk")} disabled={!!loading}>
          {loading === "addRisk" ? "..." : `Add Risk (${riskFlag})`}
        </Button>
        {riskFlag > 0 && (
          <Button variant="outline" onClick={() => setConfirmAction("clearRisk")} disabled={!!loading}>
            {loading === "clearRisk" ? "..." : "Clear Risk"}
          </Button>
        )}
      </div>

      <Dialog open={!!confirmAction} onOpenChange={(open) => { if (!open) setConfirmAction(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Confirm Action</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <p className="text-sm">{confirmAction ? confirmMessages[confirmAction] : ""}</p>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setConfirmAction(null)}>Cancel</Button>
              <Button variant={confirmAction === "ban" ? "destructive" : "default"} onClick={handleConfirm}>Confirm</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
