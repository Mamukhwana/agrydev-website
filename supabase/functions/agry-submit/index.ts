import { makeHandler, validTurnstileProof } from "./handler.mjs";

if (Deno.env.get("AGRY_PUBLIC_INTAKE_ENABLED") !== "true") {
  Deno.serve(() => new Response(null,{status:404,headers:{"cache-control":"no-store"}}));
} else {
const required = (name: string): string => {
  const value = Deno.env.get(name);
  if (!value) throw new Error("Submission service is not configured");
  return value;
};

const supabase = new URL(required("SUPABASE_URL"));
if (supabase.protocol !== "https:" || supabase.username || supabase.password ||
    supabase.pathname !== "/" || supabase.search || supabase.hash) {
  throw new Error("Submission service is not configured");
}
const serviceKey = required("SUPABASE_SERVICE_ROLE_KEY");
const turnstileSecret = required("AGRY_TURNSTILE_SECRET");
const noticeVersion = required("AGRY_PRIVACY_NOTICE_VERSION");
const publicOrigin = required("AGRY_PUBLIC_ORIGIN");
const limiterSecret = required("AGRY_RATE_LIMIT_HMAC_SECRET");
if (limiterSecret.length < 48) throw new Error("Submission service is not configured");
const limiterKey = await crypto.subtle.importKey("raw", new TextEncoder().encode(limiterSecret),
  {name:"HMAC",hash:"SHA-256"}, false, ["sign"]);
const asHex = (value: ArrayBuffer): string =>
  Array.from(new Uint8Array(value), v=>v.toString(16).padStart(2,"0")).join("");


Deno.serve(makeHandler({
  noticeVersion,
  publicOrigin,
  async verify(token: string) {
    // No IP forwarding. Each validation attempt gets its own retry identifier;
    // the DB independently enforces atomic redemption across different keys.
    const result = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: {"content-type":"application/json"},
      body: JSON.stringify({secret:turnstileSecret,response:token,idempotency_key:crypto.randomUUID()}),
      signal: AbortSignal.timeout(7_000),
      redirect: "error",
    });
    if (!result.ok) throw new Error("Challenge provider unavailable");
    const proof = await result.json();
    if (proof && Array.isArray(proof["error-codes"]) && proof["error-codes"].some((code: unknown) =>
      code === "internal-error" || code === "invalid-input-secret" || code === "missing-input-secret")) {
      throw new Error("Challenge provider unavailable");
    }
    return validTurnstileProof(proof, publicOrigin);
  },
  async persist(input: {
    kind: string; data: Record<string, unknown>; idempotencyKey: string;
    challengeHash: string; noticeVersion: string;
  }) {
    const email = String(input.data.email).trim().toLowerCase();
    const rateHash = asHex(await crypto.subtle.sign("HMAC",limiterKey,new TextEncoder().encode("agry-form-rate-v1:"+email)));
    const result = await fetch(new URL("/rest/v1/rpc/agry_insert_submission_no_mail", supabase), {
      method: "POST",
      headers: {"content-type":"application/json",apikey:serviceKey,authorization:`Bearer ${serviceKey}`},
      body: JSON.stringify({
        p_kind:input.kind, p_data:input.data, p_idempotency_key:input.idempotencyKey,
        p_challenge_hash:input.challengeHash, p_notice_version:input.noticeVersion, p_email_rate_hash:rateHash,
      }),
      signal: AbortSignal.timeout(8_000),
      redirect: "error",
    });
    if (!result.ok) throw new Error("Submission persistence unavailable");
    return await result.json();
  },
}));

}
