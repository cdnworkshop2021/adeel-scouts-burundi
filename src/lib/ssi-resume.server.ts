import { createOpenAI } from '@ai-sdk/openai';
import { streamText } from 'ai';

export async function resumerDemande(texte: string): Promise<string> {
  const apiKey = process.env['LOVABLE_API_KEY'];
  if (!apiKey) throw new Error('Assistant IA non configuré.');
  let runId: string | undefined;
  const provider = createOpenAI({
    baseURL: 'https://ai.gateway.lovable.dev/v1', apiKey,
    headers: { 'Lovable-API-Key': apiKey, 'X-Lovable-AIG-SDK': 'vercel-ai-sdk' },
    fetch: async (input, init) => {
      const headers = new Headers(init?.headers);
      if (runId) headers.set('X-Lovable-AIG-Run-ID', runId);
      const res = await fetch(input, { ...init, headers });
      runId ??= res.headers.get('X-Lovable-AIG-Run-ID') ?? undefined;
      if (res.status === 402) throw new Error('Crédits IA épuisés pour le moment.');
      if (res.status === 429) throw new Error('Assistant IA très sollicité, réessayez dans un instant.');
      if (res.status === 403) throw new Error('Assistant IA non autorisé pour ce compte.');
      return res;
    },
  });
  const result = streamText({
    model: provider.responses('openai/gpt-6-astra'),
    instructions: `Tu aides le Service Social Interne (SSI) du Groupe Scout ADEEL (Burundi) à examiner une demande d'aide déjà anonymisée.
Réponds en français, de façon neutre et bienveillante, sans juger la personne et sans décider à la place du comité.
Ne cherche jamais à identifier la personne et ne reproduis aucun nom, numéro ou adresse.
Format exact :
Besoins principaux :
- ...
Points à vérifier :
- ... (pièces, cohérence, montants, urgence)
Questions à poser au demandeur :
- ...`,
    messages: [{ role: 'user', content: `Réponses anonymisées de la demande :\n${texte}` }],
    providerOptions: { openai: { store: false, forceReasoning: true, reasoningEffort: 'low', reasoningSummary: 'auto', include: ['reasoning.encrypted_content'] } },
  });
  const out = (await result.text).trim();
  if (!out) throw new Error('Aucun résumé produit.');
  return out;
}
