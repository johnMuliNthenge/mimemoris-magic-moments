// Remembers where a visitor came from (utm tags, invite code, referrer) on
// their first visit, so it can be stored with their account at sign-up.
const KEY = "mm_attribution";
const REF_KEY = "mm_ref";

export type Attribution = {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  referrer?: string;
  landing_path?: string;
  ref?: string;
};

const clean = (v: string | null | undefined, max = 100) =>
  v ? v.trim().slice(0, max) || undefined : undefined;

export function captureAttribution() {
  if (typeof window === "undefined") return;
  try {
    const params = new URLSearchParams(window.location.search);
    const ref = clean(params.get("ref"), 12);
    if (ref) localStorage.setItem(REF_KEY, ref.toUpperCase());

    const hasUtm = ["utm_source", "utm_medium", "utm_campaign", "utm_content"].some((k) => params.get(k));
    const existing = localStorage.getItem(KEY);
    // Keep the first touch, unless this visit carries fresh utm tags.
    if (existing && !hasUtm) return;

    let referrer: string | undefined;
    try {
      const r = document.referrer ? new URL(document.referrer) : null;
      if (r && r.host !== window.location.host) referrer = r.host;
    } catch {
      referrer = undefined;
    }

    const data: Attribution = {
      utm_source: clean(params.get("utm_source")),
      utm_medium: clean(params.get("utm_medium")),
      utm_campaign: clean(params.get("utm_campaign")),
      utm_content: clean(params.get("utm_content")),
      referrer: clean(referrer, 200),
      landing_path: clean(window.location.pathname, 200),
    };
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Storage can be blocked; sign-up still works without it.
  }
}

export function setReferralCode(code: string) {
  try {
    localStorage.setItem(REF_KEY, code.trim().toUpperCase().slice(0, 12));
  } catch {
    /* ignore */
  }
}

export function getAttribution(): Attribution {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || "{}") as Attribution;
    const ref = localStorage.getItem(REF_KEY);
    return ref ? { ...data, ref } : data;
  } catch {
    return {};
  }
}

export function clearAttribution() {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(REF_KEY);
  } catch {
    /* ignore */
  }
}
