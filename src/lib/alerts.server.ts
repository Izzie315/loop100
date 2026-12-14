type Alert = { title: string; body: string; tag: string; kind: string };

export async function pushTo(accountIds: string[], alert: Alert, endpoint?: string) {
  if (accountIds.length === 0) return { accepted: 0, failed: 0 };
  const raw = process.env["VAPID_PRIVATE_JWK"];
  if (!raw) throw new Error("Alert credentials are missing");
  const privateJWK = JSON.parse(raw);
  const { buildPushHTTPRequest } = await import("@pushforge/builder");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  let query = supabaseAdmin.from("push_endpoints").select("endpoint, p256dh, auth_key").in("account_id", accountIds);
  if (endpoint) query = query.eq("endpoint", endpoint);
  const { data: rows, error } = await query;
  if (error) throw new Error("Could not read alert registrations");
  let accepted = 0;
  let failed = 0;
  await Promise.all((rows ?? []).map(async (r) => {
    try {
      const req = await buildPushHTTPRequest({
        privateJWK,
        subscription: { endpoint: r.endpoint, keys: { p256dh: r.p256dh, auth: r.auth_key } },
        message: {
          payload: alert,
          adminContact: "mailto:alerts@talkloop.app",
          options: { urgency: "high", ttl: alert.kind === "call" ? 60 : 86400 },
        },
      });
      const res = await fetch(req.endpoint, {
        method: "POST",
        headers: req.headers,
        body: req.body,
        signal: AbortSignal.timeout(10_000),
      });
      if (res.ok) { accepted++; return; }
      failed++;
      console.error("TalkLoop push provider rejected an alert", res.status);
      if (res.status === 404 || res.status === 410) {
        await supabaseAdmin.from("push_endpoints").delete().eq("endpoint", r.endpoint);
      }
    } catch {
      failed++;
      console.error("TalkLoop push request failed");
    }
  }));
  return { accepted, failed };
}