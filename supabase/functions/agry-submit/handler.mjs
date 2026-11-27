export const origin = "https://mamukhwana.github.io";
export const action = "agry_submission";
const tracks = new Set(['2027 Agric Youth Culture Development Program (Closes 6 Jan 2027)','Agrydev Farmers Club Membership','Youth Agri-Culture Camp (2027 Intake)','Agric Youth Culture Development Summit Pass']);
const partnershipTypes = new Set(['ESD Cohort Sponsorship','Municipal Food Security','DFI Investment Pipeline','Summit Sponsorship','Youth Camp Cohort Sponsorship']);
const fieldsByKind = {
  contact: new Set(['name','email','phone','message','privacyAcknowledged']),
  registration: new Set(['name','email','phone','track','category','age','location','stage','landAccess','growingSize','priorities','bottleneck','privacyAcknowledged','ageConfirmed']),
  partnership: new Set(['name','email','phone','organization','role','partnershipType','cohortScale','meetingFormat','message','privacyAcknowledged']),
};
const kinds = new Set(["contact", "registration", "partnership"]);
const uuid4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const referencePattern = /^AGRY-[0-9A-F]{24}$/;
const maximumBody = 16_384;
const limits = {
  name: 120, email: 254, phone: 40, track: 120, category: 120, age: 40,
  location: 180, stage: 120, landAccess: 120, growingSize: 120, priorities: 600,
  bottleneck: 600, organization: 180, role: 120, partnershipType: 120,
  cohortScale: 120, meetingFormat: 120, message: 3000,
};
const object = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const control = /[\u0000-\u001F\u007F]/u;
const multilineControl = /[\u0000-\u0008\u000B-\u001F\u007F]/u;
const emailPattern = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,63}$/i;

class Invalid extends Error {
  constructor(code, status = 400) { super(code); this.status = status; }
}
function text(value, limit, multiline = false) {
  if (typeof value !== "string") throw new Invalid("invalid_fields");
  const clean = value.normalize("NFC").replace(/\r\n/g, "\n").trim();
  if (Array.from(clean).length > limit || (multiline ? multilineControl : control).test(clean) ||
      /[\uD800-\uDFFF]/u.test(clean)) {
    throw new Invalid("invalid_fields");
  }
  return clean;
}
export function normalize(payload) {
  if (!object(payload) ||
      Object.keys(payload).some((key) => !["kind","data","captchaToken","idempotencyKey"].includes(key)) ||
      !kinds.has(payload.kind) || !object(payload.data) ||
      typeof payload.idempotencyKey !== "string" || !uuid4.test(payload.idempotencyKey) ||
      typeof payload.captchaToken !== "string" || !/^[!-~]{1,2048}$/.test(payload.captchaToken)) {
    throw new Invalid("invalid_request");
  }
  const raw = payload.data;
  if (raw.privacyAcknowledged !== true ||
      Object.keys(raw).some((key) => !fieldsByKind[payload.kind].has(key)) ||
      (payload.kind === "registration" && raw.ageConfirmed !== true)) {
    throw new Invalid("invalid_fields");
  }
  const data = { privacyAcknowledged: true };
  if (payload.kind === "registration") data.ageConfirmed = true;
  for (const [key, limit] of Object.entries(limits)) {
    if (!Object.hasOwn(raw, key)) continue;
    if (key === "priorities") {
      if (!Array.isArray(raw[key]) || raw[key].length > 3) throw new Invalid("invalid_fields");
      const values = raw[key].map((entry) => text(entry, 120)).filter(Boolean);
      if (values.length) data[key] = values;
    } else if (key === "age") {
      if (!Number.isInteger(raw[key]) || raw[key] < 18 || raw[key] > 120) throw new Invalid("invalid_fields");
      data.age = String(raw[key]);
    } else {
      const value = text(raw[key], limit, key === "message" || key === "bottleneck");
      if (value) data[key] = value;
    }
  }
  if (!data.name || !data.email || !emailPattern.test(data.email) ||
      data.email.split("@")[0].length > 64 || data.email.includes("..")) {
    throw new Invalid("invalid_fields");
  }
  if ((payload.kind === "contact" && !data.message) ||
      (payload.kind === "registration" && (!tracks.has(data.track) || !data.phone ||
       !/^\+?[0-9][0-9 ().-]{6,34}$/.test(data.phone) || data.phone.replace(/\D/g,'').length<7)) ||
      (payload.kind === "partnership" && (!data.organization || !partnershipTypes.has(data.partnershipType)))) {
    throw new Invalid("invalid_fields");
  }
  if (new TextEncoder().encode(JSON.stringify(data)).length > 13_000) {
    throw new Invalid("body_too_large", 413);
  }
  return { kind: payload.kind, data, captchaToken: payload.captchaToken,
    idempotencyKey: payload.idempotencyKey.toLowerCase() };
}

async function boundedJSON(request) {
  if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(request.headers.get("content-type") ?? "")) {
    throw new Invalid("unsupported_media_type", 415);
  }
  const length = request.headers.get("content-length");
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > maximumBody)) {
    throw new Invalid("body_too_large", 413);
  }
  if (!request.body) throw new Invalid("invalid_json");
  const reader = request.body.getReader();
  try {
    const buf = new Uint8Array(maximumBody);
    let size = 0;
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      if (size + value.length > maximumBody) {
        // Do not await cancellation; return promptly even on a stalled peer.
        void reader.cancel().catch(() => {});
        throw new Invalid("body_too_large", 413);
      }
      buf.set(value, size); size += value.length;
    }
    return JSON.parse(new TextDecoder("utf-8", {fatal:true}).decode(buf.subarray(0,size)));
  } catch (error) {
    if (error instanceof Invalid) throw error;
    throw new Invalid("invalid_json");
  } finally { reader.releaseLock(); }
}

const securityHeaders = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  vary: "Origin",
};
const bodyOf = (status, body, allowedOrigin = null, extra = {}) => new Response(JSON.stringify(body), {
  status, headers: { ...securityHeaders, "content-type": "application/json; charset=utf-8",
    ...(allowedOrigin ? { "access-control-allow-origin": allowedOrigin } : {}), ...extra },
});

export function validTurnstileProof(proof, publicOrigin = origin) {
  return object(proof) && proof.success === true &&
    proof.hostname === new URL(publicOrigin).hostname && proof.action === action;
}

export function makeHandler({verify, persist, noticeVersion, publicOrigin = origin}) {
  const parsedOrigin = new URL(publicOrigin);
  if (parsedOrigin.protocol !== "https:" || parsedOrigin.origin !== publicOrigin) throw new TypeError("Invalid public form origin");
  if (typeof verify !== "function" || typeof persist !== "function" ||
      !/^[a-zA-Z0-9._-]{1,64}$/.test(noticeVersion ?? "")) {
    throw new TypeError("Invalid service configuration");
  }

  return async (request) => {
    if (request.headers.get("origin") !== publicOrigin) return bodyOf(403, {error:"origin_not_allowed"}, false);
    if (request.method === "OPTIONS") {
      const asked = request.headers.get("access-control-request-method");
      const headers = (request.headers.get("access-control-request-headers") ?? "")
        .split(",").map((value) => value.trim().toLowerCase()).filter(Boolean);
      if (asked !== "POST" || headers.some((value) => value !== "content-type")) {
        return bodyOf(400, {error:"invalid_preflight"}, publicOrigin);
      }
      return new Response(null, { status:204, headers:{
        ...securityHeaders, "access-control-allow-origin":publicOrigin,
        "access-control-allow-methods":"POST", "access-control-allow-headers":"content-type",
        "access-control-max-age":"600", vary:"Origin, Access-Control-Request-Method, Access-Control-Request-Headers",
      } });
    }
    if (request.method !== "POST") return bodyOf(405, {error:"method_not_allowed"}, publicOrigin, {allow:"POST, OPTIONS"});

    try {
      const {kind, data, captchaToken, idempotencyKey} = normalize(await boundedJSON(request));
      if (!await verify(captchaToken)) return bodyOf(422, {error:"captcha_required"}, publicOrigin);
      const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(captchaToken)));
      const challengeHash = Array.from(hash, (n) => n.toString(16).padStart(2,"0")).join("");
      const receipt = await persist({kind, data, idempotencyKey, challengeHash, noticeVersion});
      if (receipt?.status === "conflict") return bodyOf(409, {error:"idempotency_conflict"}, publicOrigin);
      if (receipt?.status === "challenge_replayed") return bodyOf(422, {error:"captcha_required"}, publicOrigin);
      if (receipt?.status === "rate_limited") {
        const retry = Number.isInteger(receipt.retry_after) ? Math.max(1,Math.min(3600,receipt.retry_after)) : 60;
        return bodyOf(429, {error:"rate_limited"}, publicOrigin, {"retry-after":String(retry)});
      }
      if (receipt?.status !== "accepted" || typeof receipt.reference !== "string" ||
          !referencePattern.test(receipt.reference)) return bodyOf(503, {error:"submission_unconfirmed"}, publicOrigin);
      return bodyOf(receipt.replayed===true?200:201, {reference:receipt.reference,notification:"off"}, publicOrigin);
    } catch (error) {
      if (error instanceof Invalid) return bodyOf(error.status, {error:error.message}, publicOrigin);
      // Deliberately do not log tokens, user content, provider responses or request IDs.
      return bodyOf(503, {error:"submission_unconfirmed"}, publicOrigin);
    }
  };
}
