import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import Card from '@/components/common/card';
import { apiCall, apiUpload } from '@/components/campaign/campaign-api';
import { useDomainAccess } from '@/utils/team-access';

// Image du hero de la page d'accueil (02/12/2026) : API GET /site-hero,
// POST et DELETE /admin/site-hero/desktop|mobile. Image vide = image d'origine du site.
type Slot = 'desktop' | 'mobile';
type Hero = { desktop_url: string | null; mobile_url: string | null; updated_at: string | null };

const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Images d'origine du site (edoto/public/images/site), pour l'aperçu
const SITE = process.env.NEXT_PUBLIC_SHOP_URL || 'https://edotofamily.com';
const SLOTS: { key: Slot; title: string; detail: string; original: string }[] = [
  {
    key: 'desktop',
    title: 'Ordinateur',
    detail: 'À partir de 1024 px de large, colonne de droite sur toute la hauteur. Format portrait conseillé (2:3, par exemple 1200 × 1800).',
    original: `${SITE}/images/site/hero-entre-de-bonnes-mains-ordinateur.webp`,
  },
  {
    key: 'mobile',
    title: 'Téléphone et tablette',
    detail: 'En dessous de 1024 px, image en plein écran, cadrée par le haut. Format portrait conseillé (2:3, par exemple 1080 × 1620).',
    original: `${SITE}/images/site/hero-entre-de-bonnes-mains.webp`,
  },
];

function SlotCard({ slot, url, busy, canManage, onUpload, onRemove }: {
  slot: (typeof SLOTS)[number];
  url: string | null;
  busy: boolean;
  canManage: boolean;
  onUpload: (file?: File) => void;
  onRemove: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <Card className="flex flex-col">
      <h3 className="text-base font-semibold text-heading">{slot.title}</h3>
      <p className="mt-1 text-xs text-body">{slot.detail}</p>
      <div className="mt-4 flex justify-center rounded-md bg-[#F3F1EE] p-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url || slot.original} alt={`Image du hero, ${slot.title.toLowerCase()}`} className="max-h-80 w-auto rounded object-contain" />
      </div>
      <p className="mt-2 text-xs text-body">{url ? 'Image personnalisée.' : 'Image d’origine du site.'}</p>
      <input
        ref={input}
        type="file"
        accept={TYPES.join(',')}
        className="hidden"
        onChange={(e) => { onUpload(e.target.files?.[0]); e.target.value = ''; }}
      />
      {canManage && <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => input.current?.click()}
          className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50">
          {busy ? 'Envoi…' : url ? 'Changer l’image' : 'Choisir une image'}
        </button>
        {url && (
          <button type="button" disabled={busy} onClick={onRemove}
            className="rounded-md border border-border-200 px-4 py-2 text-sm font-medium text-heading hover:border-accent disabled:opacity-50">
            Rétablir l’image d’origine
          </button>
        )}
      </div>}
    </Card>
  );
}

export default function SiteHeroForm() {
  const [hero, setHero] = useState<Hero | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<Slot | null>(null);
  // Équipe (étape 5) : « Gérer » change les images ; « Voir » les consulte
  const { canManage } = useDomainAccess('appearance');

  const fill = (d: any) => setHero({ desktop_url: d?.desktop_url ?? null, mobile_url: d?.mobile_url ?? null, updated_at: d?.updated_at ?? null });

  useEffect(() => {
    apiCall('site-hero').then(fill).catch((e: any) => setError(e.message));
  }, []);

  const upload = async (slot: Slot, file?: File) => {
    if (!file) return;
    if (!TYPES.includes(file.type)) return toast.error('Format non accepté : choisissez une image JPEG, PNG ou WebP.');
    setBusy(slot);
    try {
      const form = new FormData();
      form.append('image', file);
      const res = await apiUpload(`admin/site-hero/${slot}`, form);
      toast.success(res.message);
      fill(res);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(null);
    }
  };

  const remove = async (slot: Slot) => {
    setBusy(slot);
    try {
      const res = await apiCall(`admin/site-hero/${slot}`, { method: 'DELETE' });
      toast.success(res.message);
      fill(res);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-heading">Image d’accueil</h2>
        <p className="mt-1 text-sm text-body">
          Grande image du haut de la page d’accueil. Une image pour ordinateur, une pour téléphone. JPEG, PNG ou WebP.
        </p>
        {hero?.updated_at && <p className="mt-1 text-xs text-body">Dernière modification : {new Date(hero.updated_at).toLocaleString('fr-FR')}</p>}
      </div>
      {error ? (
        <Card><p className="text-sm text-red-600">{error}</p></Card>
      ) : !hero ? (
        <Card><p className="text-sm text-body">Chargement…</p></Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {SLOTS.map((s) => (
            <SlotCard
              key={s.key}
              slot={s}
              canManage={canManage}
              url={s.key === 'desktop' ? hero.desktop_url : hero.mobile_url}
              busy={busy === s.key}
              onUpload={(f) => upload(s.key, f)}
              onRemove={() => remove(s.key)}
            />
          ))}
        </div>
      )}
    </>
  );
}
