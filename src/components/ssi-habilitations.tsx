import { useServerFn } from '@tanstack/react-start';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { listSSIHabilitations, setSSIHabilitation } from '@/lib/ssi.functions';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';

export function SSIHabilitation({ userId }: { userId: string }) {
  const fetch = useServerFn(listSSIHabilitations);
  const save = useServerFn(setSSIHabilitation);
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  const query = useQuery({ queryKey: ['ssi-habilitations'], queryFn: () => fetch() });
  const value = query.data?.find(h => h.user_id === userId)?.fonction ?? 'aucune';
  return <div className="mt-3 space-y-2"><p className="text-sm font-semibold">Habilitation SSI</p><Select value={value} disabled={busy || query.isPending || !!query.error} onValueChange={async v => {
    if (v !== 'aucune' && v !== 'responsable_maitrise' && v !== 'delegue_social') return;
    setBusy(true);
    try { await save({ data: { userId, fonction: v === 'aucune' ? null : v } }); await client.invalidateQueries({ queryKey: ['ssi-habilitations'] }); await client.invalidateQueries({ queryKey: ['ssi-access'] }); toast.success('Habilitation SSI enregistrée.'); }
    catch { toast.error('Habilitation impossible.'); }
    finally { setBusy(false); }
  }}><SelectTrigger aria-label="Habilitation SSI"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="aucune">Aucun accès SSI</SelectItem><SelectItem value="responsable_maitrise">Responsable de la Maîtrise</SelectItem><SelectItem value="delegue_social">Délégué aux affaires sociales</SelectItem></SelectContent></Select></div>;
}