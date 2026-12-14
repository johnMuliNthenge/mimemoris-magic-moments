// Cloudflare Pages Function for invite links (/i/CODE).
// People still get the normal app; link previews in WhatsApp, Facebook and
// others show who sent the invite and the 14-day offer.

// Public values: the same project URL and anon (publishable) key the web app
// ships in its bundle. Nothing private here.
const SUPABASE_URL = "https://dkjafqjxfrfubzedmthl.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRramFmcWp4ZnJmdWJ6ZWRtdGhsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcxNzc2NzIsImV4cCI6MjExMjc1MzY3Mn0.912woci59KE8ExXfl4nJWket2-Lvm4-xMLepXiQ9taw";
import { BRAND } from "../../src/config/brand";

const APP_NAME = BRAND.name;

type Ctx = {
  params: { code?: string | string[] };
  request: Request;
  next: () => Promise<Response>;
};

const escapeAttr = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

async function inviterName(code: string): Promise<string | null> {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_invite_info`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ _code: code }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { valid?: boolean; inviter_first_name?: string | null } | null;
    if (!data?.valid) return null;
    return (data.inviter_first_name || "").slice(0, 40) || "";
  } catch {
    return null;
  }
}

export const onRequestGet = async (ctx: Ctx) => {
  const raw = Array.isArray(ctx.params.code) ? ctx.params.code[0] : ctx.params.code || "";
  const code = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
  const page = await ctx.next();
  if (!code || !(page.headers.get("content-type") || "").includes("text/html")) return page;

  const name = await inviterName(code);
  if (name === null) return page;

  const title = name ? `${name} invited you to ${APP_NAME}` : `You're invited to ${APP_NAME}`;
  const desc = "Keep your family's memories in one private place. Join with this invite and get 14 days free, no card needed.";
  const url = new URL(ctx.request.url);
  const pageUrl = `${url.origin}/i/${code}`;

  const setContent = (value: string) => ({
    element(el: { setAttribute: (k: string, v: string) => void }) {
      el.setAttribute("content", value);
    },
  });

  // HTMLRewriter is a Cloudflare Workers global.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const Rewriter = (globalThis as any).HTMLRewriter;
  return new Rewriter()
    .on("title", {
      element(el: { setInnerContent: (v: string) => void }) {
        el.setInnerContent(escapeAttr(title));
      },
    })
    .on('meta[property="og:title"]', setContent(title))
    .on('meta[name="twitter:title"]', setContent(title))
    .on('meta[property="og:description"]', setContent(desc))
    .on('meta[name="twitter:description"]', setContent(desc))
    .on('meta[name="description"]', setContent(desc))
    .on('meta[property="og:url"]', setContent(pageUrl))
    .transform(page);
};
