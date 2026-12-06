import { makeIssueInvite, teamProvider } from '../_shared/team.mjs';

Deno.serve(makeIssueInvite(teamProvider({
  url: Deno.env.get('SUPABASE_URL'), apiKey: Deno.env.get('SUPABASE_ANON_KEY'),
})));
