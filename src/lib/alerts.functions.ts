import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const input = z.object({
  kind: z.enum(["note", "loop", "call"]),
  id: z.string().uuid(),
});

export const raiseAlert = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => input.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { pushTo } = await import("@/lib/alerts.server");
    const { data: me } = await supabase
      .from("profiles")
      .select("first_name, last_name")
      .eq("id", userId)
      .maybeSingle();
    const who = me ? `${me.first_name} ${me.last_name}`.trim() : "Someone";

    const preview = (body: string | null, hasMedia: boolean) =>
      body?.trim() ? body.trim().slice(0, 140) : hasMedia ? "Attachment" : "New note";
    let delivery = { accepted: 0, failed: 0 };

    if (data.kind === "note") {
      const { data: n } = await supabase
        .from("notes")
        .select("author_id, addressee_id, body, media_url")
        .eq("id", data.id)
        .maybeSingle();
      if (!n || n.author_id !== userId || n.addressee_id === userId) return { ok: false, accepted: 0, failed: 0 };
      await pushTo([n.addressee_id], {
        title: who,
        body: preview(n.body, !!n.media_url),
        tag: `note-${data.id}`,
        kind: "note",
      });
    } else if (data.kind === "loop") {
      const { data: n } = await supabase
        .from("group_notes")
        .select("author_id, group_id, body, media_url")
        .eq("id", data.id)
        .maybeSingle();
      if (!n || n.author_id !== userId) return { ok: false, accepted: 0, failed: 0 };
      const [{ data: g }, { data: members }] = await Promise.all([
        supabase.from("groups").select("name").eq("id", n.group_id).maybeSingle(),
        supabase.from("group_members").select("member_id").eq("group_id", n.group_id),
      ]);
      const ids = (members ?? []).map((m) => m.member_id).filter((id) => id !== userId);
      await pushTo(ids, {
        title: g?.name ? `${who} · ${g.name}` : who,
        body: preview(n.body, !!n.media_url),
        tag: `loop-${data.id}`,
        kind: "note",
      });
    } else {
      const { data: c } = await supabase
        .from("calls")
        .select("caller_id, callee_id, status")
        .eq("id", data.id)
        .maybeSingle();
      if (!c || c.caller_id !== userId || c.status !== "ringing") return { ok: false, accepted: 0, failed: 0 };
      await pushTo([c.callee_id], {
        title: `${who} is calling`,
        body: "Tap to open TalkLoop and answer",
        tag: `call-${data.id}`,
        kind: "call",
      });
    }
    return { ok: true };
  });

export const testDeviceAlert = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ endpoint: z.string().url() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: registration, error } = await context.supabase.from("push_endpoints")
      .select("endpoint").eq("account_id", context.userId).eq("endpoint", data.endpoint).maybeSingle();
    if (error || !registration) throw new Error("This device is not registered");
    const { pushTo } = await import("@/lib/alerts.server");
    return pushTo([context.userId], {
      title: "TalkLoop", body: "Your test alert", kind: "note", tag: `test-${crypto.randomUUID()}`,
    }, registration.endpoint);
  });
