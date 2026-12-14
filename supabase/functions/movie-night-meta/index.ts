import { withRequestGuard } from '../_shared/request-guard.ts';
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const respond = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, 'Content-Type': 'application/json' },
});

Deno.serve(withRequestGuard(async (request, body) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return respond({ error: 'Method not allowed' }, 405);

  const apiKey = Deno.env.get('OMDB_API_KEY');
  if (!apiKey) return respond({ error: 'Movie metadata is not configured' }, 503);

  try {
    const { title, year, country = 'US' } = body;
    if (typeof title !== 'string' || !title.trim()) return respond({ error: 'A movie title is required' }, 400);
    const params = new URLSearchParams({ apikey: apiKey, t: title.trim(), type: 'movie' });
    if (typeof year === 'number' || typeof year === 'string') params.set('y', String(year));
    const omdbResponse = await fetch('https://www.omdbapi.com/?' + params);
    if (!omdbResponse.ok) throw new Error('OMDb request failed');
    const movie = await omdbResponse.json();
    if (movie.Response === 'False') return respond({ imdbRating: null, watchUrl: 'https://www.justwatch.com/' + String(country).toLowerCase() + '/search?q=' + encodeURIComponent(title.trim()) });
    return respond({
      imdbRating: movie.imdbRating && movie.imdbRating !== 'N/A' ? movie.imdbRating : null,
      imdbId: movie.imdbID ?? null,
      watchUrl: 'https://www.justwatch.com/' + String(country).toLowerCase() + '/search?q=' + encodeURIComponent(movie.Title ?? title.trim()),
    });
  } catch (error) {
    console.error(error);
    return respond({ error: 'Unable to load movie metadata' }, 502);
  }
}, { methods: ['POST'] }));
