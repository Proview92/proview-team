// Proview Team: phone alerts to staff (separate from team-api so that function stays untouched).
// POST team-push/api/send { to:[pids], title, body, tag } -> { n }
// Same sign-in as team-api: Supabase login (pt_gate) plus the person token (x-token). Only owner, admin or manager may send.
import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import { sendPush } from "./webpush.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-site, x-token",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const send = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
// deno-lint-ignore no-explicit-any
type Any = any;
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (s: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const findIn = (st: Any, k: string, id: Any) => ((st && st[k]) || []).find((x: Any) => x && String(x.id) === String(id));
const short = (v: unknown, n: number) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n);

async function getVapid(db: SupabaseClient) {
  const subject = Deno.env.get("VAPID_SUBJECT") || "mailto:botechsystm@gmail.com";
  const ep = Deno.env.get("VAPID_PUBLIC"), es = Deno.env.get("VAPID_PRIVATE");
  if (ep && es) return { pub: ep, priv: es, subject };
  const r = await db.from("pt_server_keys").select("value").eq("name", "vapid").maybeSingle();
  const v = r.data && (r.data as Any).value;
  return v && v.pub && v.priv ? { pub: String(v.pub), priv: String(v.priv), subject } : { pub: "", priv: "", subject };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const path = new URL(req.url).pathname.replace(/^.*\/team-push\/?/, "").replace(/\/+$/, "");
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: ud } = await db.auth.getUser(jwt);
    const user = ud?.user;
    if (!user) return send({ error: "auth" }, 401);
    const site = String(req.headers.get("x-site") || "");
    if (!/^[a-z0-9][a-z0-9-]{1,60}$/.test(site)) return send({ error: "site" }, 400);
    const g = await db.rpc("pt_gate", { p_user: user.id, p_site: site });
    if (g.error) throw g.error;
    const gate = g.data as Any;
    if (!gate?.exists || (!gate.master && !gate.role)) return send({ error: "site" }, 403);
    if (!gate.master && !gate.ok) return send({ error: "licence" }, 402);

    const tk = req.headers.get("x-token") || "";
    const th = tk ? await sha(tk) : "";
    const ss = th ? await db.from("pt_site_sessions").select("pid,exp,user_id").eq("token_sha256", th).eq("site", site).maybeSingle() : null;
    const sess = ss?.data && new Date(ss.data.exp).getTime() > Date.now() && (!ss.data.user_id || ss.data.user_id === user.id) ? ss.data : null;
    const st = await db.from("pt_site_state").select("rev,data").eq("id", site).maybeSingle();
    if (st.error || !st.data) return send({ error: "state" }, 404);
    let state: Any = st.data.data; let rev = Number(st.data.rev);
    const u = sess ? findIn(state, "people", sess.pid) : null;
    if (!u || u.archived) return send({ error: "token" }, 401);

    if (path === "api/send" && req.method === "POST") {
      if (!(u.role === "owner" || u.role === "admin" || u.role === "manager")) return send({ error: "no" }, 403);
      let b: Any = {}; try { b = await req.json(); } catch (_) { /* empty */ }
      const to = new Set((Array.isArray(b.to) ? b.to : []).slice(0, 100).map(String));
      const vapid = await getVapid(db);
      if (!vapid.pub || !vapid.priv) return send({ error: "nopush" }, 503);
      const msg = { title: short(b.title, 80) || "Proview Team", body: short(b.body, 300), tag: short(b.tag, 40) || "rota" };
      const subs: Any[] = (Array.isArray(state.pushSubs) ? state.pushSubs : []).filter((x: Any) => to.has(String(x.pid)) && (() => { const p = findIn(state, "people", x.pid); return p && !p.archived; })());
      let ok = 0; const dead: string[] = [];
      for (const sb of subs.slice(0, 60)) {
        const s = await sendPush(sb, msg, vapid);
        if (s >= 200 && s < 300) ok++; else if (s === 404 || s === 410) dead.push(sb.id);
      }
      if (dead.length) {
        const cur = await db.from("pt_site_state").select("rev,data").eq("id", site).maybeSingle();
        if (cur.data) {
          const left = ((cur.data.data as Any).pushSubs || []).filter((x: Any) => !dead.includes(x.id));
          const nd = { ...(cur.data.data as Any), pushSubs: left };
          await db.rpc("pt_state_commit", { p_site: site, p_rev: Number(cur.data.rev), p_data: nd, p_ops: [{ k: "pushSubs", set: left }] });
        }
      }
      return send({ n: ok, tried: subs.length });
    }
    return send({ error: "route" }, 404);
  } catch (e) { console.error("team-push", e); return send({ error: "server" }, 500); }
});
