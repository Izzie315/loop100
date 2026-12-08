import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { playDing } from "@/lib/ringtone";

export function useAlertSounds(accountId: string | undefined) {
  useEffect(() => {
    if (!accountId) return;
    let cancelled = false;
    const groupChannels = new Map<string, ReturnType<typeof supabase.channel>>();
    const ding = () => {
      if (document.visibilityState === "visible") playDing();
    };
    const direct = supabase.channel(`tl-note-alert-${accountId}-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notes", filter: `addressee_id=eq.${accountId}` }, ding)
      .subscribe();
    const joinGroups = async () => {
      const { data } = await supabase.from("group_members").select("group_id").eq("member_id", accountId);
      if (cancelled) return;
      const ids = new Set((data ?? []).map((row) => row.group_id));
      for (const [id, channel] of groupChannels) {
        if (!ids.has(id)) { void supabase.removeChannel(channel); groupChannels.delete(id); }
      }
      for (const id of ids) {
        if (groupChannels.has(id)) continue;
        const channel = supabase.channel(`tl-group-alert-${id}-${crypto.randomUUID()}`)
          .on("postgres_changes", { event: "INSERT", schema: "public", table: "group_notes", filter: `group_id=eq.${id}` }, (payload) => {
            if (payload.new["author_id"] !== accountId) ding();
          }).subscribe();
        groupChannels.set(id, channel);
      }
    };
    const membership = supabase.channel(`tl-alert-membership-${accountId}-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "group_members", filter: `member_id=eq.${accountId}` }, () => void joinGroups())
      .subscribe();
    void joinGroups();
    document.addEventListener("visibilitychange", joinGroups);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", joinGroups);
      void supabase.removeChannel(direct);
      void supabase.removeChannel(membership);
      for (const channel of groupChannels.values()) void supabase.removeChannel(channel);
    };
  }, [accountId]);
}