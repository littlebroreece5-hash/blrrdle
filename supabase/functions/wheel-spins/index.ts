import { withRequestGuard } from '../_shared/request-guard.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
};
const respond = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });

Deno.serve(withRequestGuard(async (request, body) => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'GET' && request.method !== 'POST') return respond({ error: 'Method not allowed.' }, 405);
  try {
    let spinId: string | null = null;
    if (request.method === 'POST') {
      if (typeof body?.spinId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.spinId)) {
        return respond({ error: 'A valid spin ID is required.' }, 400);
      }
      spinId = body.spinId;
    }
    const client = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '');
    const { data, error } = await client.rpc('wheel_spin_total', { p_spin_id: spinId });
    if (error || !data?.[0]) return respond({ error: 'Spin count is temporarily unavailable.' }, 503);
    const total = data[0];
    return respond({
      date: total.spin_day,
      totalSpins: Number(total.total_spins),
      resetsAt: total.resets_at,
      serverNow: new Date().toISOString(),
    });
  } catch {
    return respond({ error: 'Spin count is temporarily unavailable.' }, 503);
  }
}, { methods: ['GET', 'POST'] }));
