import { createOpenAI } from '@ai-sdk/openai';
import { streamText } from 'ai';

export type OnboardingProfile = { nom: string; roles: string[]; fonction?: string | undefined; unite?: string | undefined; notes?: string | undefined };

/** Génère une liste personnalisée d'étapes d'accueil. Le résultat est consommé côté serveur. */
export async function generateOnboarding(profile: OnboardingProfile): Promise<string[]> {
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
      return res;
    },
  });
  const result = streamText({
    model: provider.responses('openai/gpt-6-astra'),
    instructions: `Tu es l'assistant d'accueil du Groupe Scout ADEEL (scoutisme musulman, Burundi, devise « Justice - Unité - Service »).
Unités : Meute (Louveteaux, sizaines), Troupe (Éclaireurs, patrouilles), Grappe (Pionniers, sections), Route (Routiers, équipes).
L'espace membres propose : tableau de bord, page Unités (membres et activités), page Administration (comptes et rôles), gestion des contenus du site (textes, actualités, galerie, corbeille 30 jours).
Règles : ne jamais publier de données personnelles ni de finances internes ; photos d'enfants seulement avec autorisation écrite des parents ; changer son mot de passe provisoire dès la première connexion.
Rédige en français 6 à 9 étapes d'accueil concrètes, adaptées au rôle et au profil. Une étape par ligne, commençant par "- ", sans titre ni conclusion.`,
    messages: [{ role: 'user', content: `Nouveau compte :\nNom : ${profile.nom}\nRôle(s) : ${profile.roles.join(', ')}\nFonction : ${profile.fonction || 'non précisée'}\nUnité : ${profile.unite || 'aucune'}\nRemarques : ${profile.notes || 'aucune'}` }],
    providerOptions: { openai: { store: false, forceReasoning: true, reasoningEffort: 'low', reasoningSummary: 'auto', include: ['reasoning.encrypted_content'] } },
  });
  const text = await result.text;
  const steps = text.split('\n').map(l => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim()).filter(Boolean);
  if (!steps.length) throw new Error('Aucune étape générée.');
  return steps;
}
