import { createFileRoute } from '@tanstack/react-router';
import { demandePubliqueSchema, validerPieces, MAX_TOTAL, campagnePubliqueOuverte } from '@/lib/ssi-public';

const headers = { 'Cache-Control': 'no-store' };
export const Route = createFileRoute('/api/ssi-demande')({ server: { handlers: {
  GET: async () => {
    const token = crypto.randomUUID();
    return Response.json({ token }, { headers: { ...headers, 'Set-Cookie': `ssi-form=${token}; HttpOnly; SameSite=Strict; Path=/api/ssi-demande; Max-Age=1800; Secure` } });
  },
  POST: async ({ request }) => {
    const reply = (error: string, status = 400) => Response.json({ error }, { status, headers });
    const origin = request.headers.get('origin');
    if (!origin || origin !== new URL(request.url).origin) return reply('Envoi non autorisé.', 403);
    const cookie = request.headers.get('cookie')?.match(/(?:^|;\s*)ssi-form=([^;]+)/)?.[1];
    if (!cookie || cookie !== request.headers.get('x-ssi-form')) return reply('Rechargez le formulaire avant de réessayer.', 403);
    if (!request.headers.get('content-type')?.startsWith('multipart/form-data')) return reply('Format invalide.');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const ip = request.headers.get('cf-connecting-ip') || 'local';
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip)))).map(b => b.toString(16).padStart(2, '0')).join('');
    const rate = await supabaseAdmin.rpc('ssi_public_rate_limit', { _cle: hash });
    if (rate.error) return reply('Service momentanément indisponible.', 503);
    if (!rate.data) return reply('Trop de tentatives. Réessayez plus tard.', 429);
    const pieces: string[] = [];
    try {
      // Bound streamed input too; Content-Length can be absent or forged.
      const reader = request.body?.getReader();
      if (!reader) return reply('Formulaire vide.');
      const chunks: Uint8Array[] = []; let size = 0;
      while (true) { const chunk = await reader.read(); if (chunk.done) break; size += chunk.value.byteLength; if (size > MAX_TOTAL + 65536) { await reader.cancel(); return reply('Les documents dépassent 12 Mo au total.', 413); } chunks.push(chunk.value); }
      const body = new Uint8Array(size); let offset = 0; for (const c of chunks) { body.set(c, offset); offset += c.length; }
      const form = await new Response(body, { headers: { 'Content-Type': request.headers.get('content-type') ?? '' } }).formData();
      const parsed = demandePubliqueSchema.safeParse(Object.fromEntries(['campagne_id', 'nom', 'contact', 'motif', 'website'].map(k => [k, form.get(k)])));
      const files = form.getAll('pieces').filter((f): f is File => typeof f !== 'string');
      if (!parsed.success || !validerPieces(files)) return reply('Vérifiez les champs et joignez 1 à 5 documents PDF, JPG ou PNG (10 Mo par pièce, 12 Mo au total).');
      const c = await supabaseAdmin.from('ssi_campagnes').select('externe,ouverture,fermeture').eq('id', parsed.data.campagne_id).maybeSingle();
      const jour = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Bujumbura', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
      if (c.error || !c.data || !campagnePubliqueOuverte(c.data, jour)) return reply('Cette campagne est fermée.', 403);
      for (const file of files) {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const valid = file.type === 'application/pdf' ? new TextDecoder().decode(bytes.slice(0, 5)) === '%PDF-' : file.type === 'image/png' ? [137,80,78,71,13,10,26,10].every((b,i) => bytes[i] === b) : bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
        if (!valid) throw new Error('invalid-file');
        const ext = file.type === 'application/pdf' ? 'pdf' : file.type === 'image/png' ? 'png' : 'jpg';
        const path = `public/${crypto.randomUUID()}.${ext}`;
        const upload = await supabaseAdmin.storage.from('ssi-justificatifs').upload(path, bytes, { contentType: file.type });
        if (upload.error) throw new Error('upload');
        pieces.push(path);
      }
      const d = parsed.data;
      const saved = await supabaseAdmin.rpc('ssi_submit_public', { _campagne: d.campagne_id, _nom: d.nom, _contact: d.contact, _motif: d.motif, _pieces: pieces });
      if (saved.error) throw new Error('save');
      return Response.json({ success: true }, { headers });
    } catch {
      if (pieces.length) await supabaseAdmin.storage.from('ssi-justificatifs').remove(pieces);
      return reply('Demande non enregistrée. Vérifiez vos documents ou réessayez plus tard.');
    }
  },
} } });