const origin = 'https://admin.agrydev.co.za';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const tokenHash = /^[a-zA-Z0-9_-]{32,256}$/;
const headers = {
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Content-Type': 'application/json',
  Vary: 'Origin',
};
const reply = (status, value) => new Response(value === undefined ? null : JSON.stringify(value), {status, headers});

async function readBody(request) {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  let size = 0;
  const chunks = [];
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 1024) { await reader.cancel(); return null; }
      chunks.push(value);
    }
    const body = JSON.parse(await new Blob(chunks).text());
    return body && typeof body === 'object' && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

function endpoint(action) {
  return async request => {
    const caller = request.headers.get('origin');
    if (caller && caller !== origin) return reply(403, {error: 'Origin unavailable'});
    if (request.method === 'OPTIONS') return reply(204);
    if (request.method !== 'POST') return reply(405, {error: 'POST required'});
    const body = await readBody(request);
    if (!body) return reply(400, {error: 'Invalid request'});
    try {
      return await action(request, body);
    } catch {
      // Upstream responses may contain account credentials. Never log or relay them.
      return reply(503, {error: 'Invitation service unavailable. Try again shortly.'});
    }
  };
}

export function teamProvider({url, apiKey, request = fetch}) {
  const base = new URL(url);
  if (base.protocol !== 'https:' || base.username || base.password || base.pathname !== '/' || base.search || base.hash || !apiKey) {
    throw new Error('Invitation service configuration is incomplete');
  }
  return async (path, args, authorization = 'Bearer ' + apiKey) => {
    const res = await request(new URL(path, base), {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8500),
      headers: {apikey: apiKey, authorization, 'Content-Type': 'application/json'},
      body: JSON.stringify(args),
    });
    if (!res.ok) {
      // PostgREST returns 400 for invalid RPC input and 401/403 for authorization.
      if ([400,401,403,409,422].includes(res.status)) return null;
      throw new Error('Provider unavailable');
    }
    return res.status === 204 ? true : res.json();
  };
}

export function makeIssueInvite(call) {
  return endpoint(async (request, body) => {
    const auth = request.headers.get('authorization') || '';
    if (!/^Bearer [^\s]+$/i.test(auth)) return reply(401, {error: 'Sign in with MFA'});
    if (typeof body.email !== 'string' || body.email.length > 254 || !['editor','reviewer'].includes(body.role)) {
      return reply(400, {error: 'Enter an email address and team role'});
    }
    const result = await call('/rest/v1/rpc/agry_team_issue_invite', {p_email: body.email, p_role: body.role}, auth);
    if (!result) return reply(409, {error: 'Invitation unavailable. For a confirmed account, assign its role using its email address.'});
    if (!uuid.test(result.ticket) || !Number.isFinite(Date.parse(result.expiresAt))) throw new Error('Invalid result');
    const url = new URL('/login/', origin);
    url.hash = new URLSearchParams({ticket: result.ticket}).toString();
    return reply(200, {url: url.href, expiresAt: result.expiresAt});
  });
}

export function makeRedeemInvite(call) {
  return endpoint(async (_request, body) => {
    const unavailable = () => reply(410, {error: 'Invitation unavailable. Ask the owner for a fresh link.'});
    if (typeof body.ticket !== 'string' || !uuid.test(body.ticket)) return unavailable();
    if (typeof body.password !== 'string' || [...body.password].length < 8 ||
        new TextEncoder().encode(body.password).length > 72) {
      return reply(422, {error: 'Choose a password of at least eight characters and at most 72 bytes.'});
    }
    const claim = await call('/rest/v1/rpc/agry_team_claim_invite', {p_ticket: body.ticket});
    if (!claim) return unavailable();
    if (!uuid.test(claim.marker) || !uuid.test(claim.id) || !uuid.test(claim.attempt) || typeof claim.email !== 'string') {
      throw new Error('Invalid claim');
    }
    // Set the recipient's password in a new-only operation, before confirmation.
    // A lost verification response can then be recovered by signing in normally.
    const previous = claim.userId != null;
    let userId = claim.userId;
    if (!previous) {
      const created = await call('/auth/v1/admin/users', {
        email: claim.email, password: body.password, email_confirm: false,
        app_metadata: {agry_team_invitation: claim.marker},
      });
      if (!created) {
        await call('/rest/v1/rpc/agry_team_retry_invite', {p_id:claim.id,p_attempt:claim.attempt});
        return reply(422, {error: 'Account could not be created. Check the password or ask the owner about this address.'});
      }
      if (!uuid.test(created.id) || created.email?.toLowerCase() !== claim.email || created.email_confirmed_at ||
          created.app_metadata?.agry_team_invitation !== claim.marker) return unavailable();
      userId = created.id;
    }
    if (!uuid.test(userId)) return unavailable();
    // GoTrue refuses confirmed accounts for this type. An existing unconfirmed
    // target is eligible only after the database matched its protected app metadata.
    const user = await call('/auth/v1/admin/generate_link', {type:'invite',email:claim.email});
    if (!user || user.verification_type !== 'invite' || user.id !== userId ||
        user.email?.toLowerCase() !== claim.email || user.email_confirmed_at ||
        user.app_metadata?.agry_team_invitation !== claim.marker || !tokenHash.test(user.hashed_token)) {
      return unavailable();
    }
    const bound = await call('/rest/v1/rpc/agry_team_bind_invite', {
      p_id: claim.id, p_attempt: claim.attempt, p_user_id: user.id,
    });
    if (bound !== true) return unavailable();
    return reply(200, {tokenHash: user.hashed_token, passwordPreviouslySet: previous});
  });
}
