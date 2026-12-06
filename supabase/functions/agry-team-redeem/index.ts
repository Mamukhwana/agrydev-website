import { makeRedeemInvite, teamProvider } from '../_shared/team.mjs';

Deno.serve(makeRedeemInvite(teamProvider({
  url: Deno.env.get('SUPABASE_URL'), apiKey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
})));
