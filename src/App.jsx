const _formatMGA = (montant) => (typeof formatMGA === "function" ? formatMGA(montant) : new Intl.NumberFormat("fr-MG", { maximumFractionDigits: 0 }).format(Number(montant) || 0) + " MGA");



import { supabase } from './supabaseClient';
import React, { useState, useEffect, useMemo } from 'react';
import {

  Search, ShoppingCart, User, Store, Heart, Bell, Plus, Trash2, Edit3,
  CheckCircle, Truck, Package, CreditCard, MapPin, Star, DollarSign,
  AlertCircle, Eye, LogOut, ShieldCheck, Tag,
  ArrowUpRight, Menu, Sun, Moon, ChevronDown, Sparkles, Flame, Layers, ChevronLeft
, Folder } from 'lucide-react';

async function compresserEtUploaderDansMedia(
  supabase,
  file,
  {
    dossier = "produits",
    prefix = "img",
    maxWidth = 1080,
    maxSizeKB = 250,
    minQuality = 0.35,
  } = {}
) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const img = await new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = dataUrl;
  });

  let width = img.width;
  let height = img.height;
  if (width > maxWidth || height > maxWidth) {
    const ratio = Math.min(maxWidth / width, maxWidth / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  const toJpegBlob = (w, h, q) => {
    canvas.width = w;
    canvas.height = h;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    return new Promise((resolve) => {
      canvas.toBlob((b) => resolve(b), "image/jpeg", q);
    });
  };

  let quality = 0.8;
  let blob = await toJpegBlob(width, height, quality);
  const maxBytes = maxSizeKB * 1024;

  while (blob && blob.size > maxBytes && quality > minQuality) {
    quality = Math.max(minQuality, Number((quality - 0.1).toFixed(2)));
    blob = await toJpegBlob(width, height, quality);
  }

  while (blob && blob.size > maxBytes && (width > 480 || height > 480)) {
    width = Math.round(width * 0.8);
    height = Math.round(height * 0.8);
    blob = await toJpegBlob(width, height, Math.max(minQuality, quality));
  }

  if (!blob) throw new Error("Échec de la compression de l'image.");

  const cleanDossier = String(dossier || "produits").replace(/^\/+|\/+$/g, "");
  const filePath = `${cleanDossier}/${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.jpg`;

  const { error } = await supabase.storage
    .from("media")
    .upload(filePath, blob, { contentType: "image/jpeg", upsert: true });

  if (error) throw error;

  const { data } = supabase.storage.from("media").getPublicUrl(filePath);
  return {
    filePath,
    publicUrl: data.publicUrl,
    sizeKB: Math.round(blob.size / 1024),
  };
}


const BRAND = 'sera 401.mg';

const CATEGORIES = [
  'Téléphones et accessoires',
  'Informatique et électronique',
  'Mode et vêtements',
  'Beauté et parfumerie',
  'Maison et décoration',
  'Santé et matériel médical',
  'Électroménager',
  'Alimentation',
  'Automobile et accessoires',
  'Sport et loisirs'
];

const VILLES_MADAGASCAR = [
  { nom: 'Mahajanga', fraisDomicile: 5000, fraisRelais: 2500, transporteur: 'Livraison Locale Majunga' }
];

const QUARTIERS_MAJUNGA = [
  'Mahabibo',
  'Amborovy',
  'Tsararano',
  'Marovato',
  'Mangatokana',
  'Abattoir',
  'Antanimalandy',
  'Tanambao Sotema',
  'Ampisikina',
  'Belobaka',
  'Aranta',
  'Majunga Be',
  'Tsaramandroso',
  'Morafeno',
  'Mahavoky',
  'Mangavato',
  'Ambalavola'
];

const METHODES_PAIEMENT = [
  { id: 'mvola', nom: 'MVola', code: '034 / 038', couleur: 'bg-yellow-500 text-black' },
  { id: 'orange', nom: 'Orange Money', code: '032 / 037', couleur: 'bg-orange-500 text-white' },
  { id: 'airtel', nom: 'Airtel Money', code: '033', couleur: 'bg-red-600 text-white' },
  { id: 'cod', nom: 'Paiement à la livraison', code: 'Espèces', couleur: 'bg-[#ef233c] text-white' },
  { id: 'virement', nom: 'Virement bancaire', code: 'BNI / BOA / BFV', couleur: 'bg-slate-700 text-white' }
];

const STATUTS_COMMANDE = [
  'En attente de paiement',
  'Paiement confirmé',
  'Commande confirmée',
  'En préparation',
  'Expédiée',
  'En livraison',
  'Livrée',
  'Annulée'
];

const formatMGA = (montant) =>
  new Intl.NumberFormat('fr-MG', { maximumFractionDigits: 0 }).format(Number(montant) || 0) + ' MGA';

const lireFichierBase64 = (file) =>
  new Promise((resolve, reject) => {
    if (!file) return resolve('');
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const uploaderImageSupabase = async (file, dossier = 'divers') => {
  if (!file) return '';
  const isImage = typeof file.type === "string" ? file.type.startsWith("image/") : true;
  if (!supabase || !isImage) return await lireFichierBase64(file);
  try {
    const res = await compresserEtUploaderDansMedia(supabase, file, {
      dossier,
      prefix: "img",
      maxWidth: 1080,
      maxSizeKB: 250,
      minQuality: 0.35,
    });
    return res?.publicUrl || "";
  } catch (err) {
    console.warn("Erreur compression/upload image:", err);
    return "";
  }
};

const extraireCheminMediaSupabase = (url) => {
  if (!url || typeof url !== "string" || !url.startsWith("http")) return null;
  const marker = "/storage/v1/object/public/media/";
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(url.slice(idx + marker.length).split("?")[0]);
};

const supprimerImageSupabase = async (url) => {
  const chemin = extraireCheminMediaSupabase(url);
  if (!chemin || !supabase) return false;
  try {
    const { error } = await supabase.storage.from("media").remove([chemin]);
    if (error) {
      console.warn("Erreur suppression image bucket media:", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn("Exception suppression image bucket media:", err);
    return false;
  }
};


const chargerStorage = (cle, defaut) => {
  try {
    const brut = localStorage.getItem(`sera401mg_${cle}`);
    return brut ? JSON.parse(brut) : defaut;
  } catch {
    return defaut;
  }
};

const LogoMarque = ({ onClick }) => (
  <button onClick={onClick} className="flex items-center text-left focus:outline-none shrink-0 group">
    <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white border-2 border-[#ef233c] p-1 shadow-sm group-hover:scale-105 transition-transform">
      <img
        src="/logo-401.png"
        alt={BRAND}
        className="w-full h-full object-contain rounded-md"
      />
    </span>
  </button>
);

const BlocDevenirVendeurClient = ({
  utilisateurActif,
  demandesVendeur,
  setDemandesVendeur,
  formDemandeVendeur,
  setFormDemandeVendeur,
  uploadCinEtat,
  setUploadCinEtat,
  notifierToast,
  VILLES_MADAGASCAR,
  CATEGORIES,
  supabase
}) => {
  const maDemande = (demandesVendeur || []).find((d) => d.userId === utilisateurActif?.id);

  const soumettreDemandeVendeur = (e) => {
    e.preventDefault();
    if (!formDemandeVendeur?.cinRecto || !formDemandeVendeur?.cinVerso) {
      notifierToast("Veuillez capturer le CIN recto et le CIN verso avec la caméra.", "erreur");
      return;
    }
    const nouvelleDemande = {
      id: "dem_" + Date.now(),
      userId: utilisateurActif.id,
      email: utilisateurActif.email,
      ...formDemandeVendeur,
      statut: "en_attente",
      creeLe: new Date().toLocaleString("fr-FR")
    };
    setDemandesVendeur((prev) => [nouvelleDemande, ...(prev || []).filter((d) => d.userId !== utilisateurActif.id)]);
    notifierToast("Votre dossier de demande vendeur a été envoyé à l'administrateur.");
  };

  if (maDemande && maDemande.statut === "en_attente") {
    return (
      <div className="bg-white p-6 rounded-3xl border border-amber-200 space-y-2 text-xs">
        <p className="font-extrabold text-sm text-amber-700">Dossier en cours de validation</p>
        <p className="text-gray-600">Boutique demandée : <span className="font-bold">{maDemande.nomBoutique}</span> ({maDemande.ville})</p>
        <p className="text-gray-500">Seul un administrateur peut valider votre passage au rôle vendeur.</p>
      </div>
    );
  }

  return (
    <form onSubmit={soumettreDemandeVendeur} className="bg-white p-6 rounded-3xl border border-gray-100 space-y-4 text-xs">
      <h2 className="text-base font-extrabold text-gray-900">Formulaire de demande vendeur</h2>
      {maDemande?.statut === "refusee" && (
        <p className="p-3 rounded-xl bg-red-50 text-red-700 font-semibold">Votre précédente demande a été refusée. Vous pouvez soumettre un nouveau dossier.</p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block font-bold mb-1">Nom complet (selon CIN) *</label>
          <input required type="text" value={formDemandeVendeur?.nomComplet || ""} onChange={(e) => setFormDemandeVendeur((p) => ({ ...p, nomComplet: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl border border-gray-200" />
        </div>
        <div>
          <label className="block font-bold mb-1">Numéro CIN *</label>
          <input required type="text" value={formDemandeVendeur?.numeroCin || ""} onChange={(e) => setFormDemandeVendeur((p) => ({ ...p, numeroCin: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl border border-gray-200" />
        </div>
        <div>
          <label className="block font-bold mb-1">Date de délivrance CIN *</label>
          <input required type="date" value={formDemandeVendeur?.dateCin || ""} onChange={(e) => setFormDemandeVendeur((p) => ({ ...p, dateCin: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl border border-gray-200" />
        </div>
        <div>
          <label className="block font-bold mb-1">Lieu de délivrance CIN *</label>
          <input required type="text" value={formDemandeVendeur?.lieuCin || ""} onChange={(e) => setFormDemandeVendeur((p) => ({ ...p, lieuCin: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl border border-gray-200" />
        </div>
        <div>
          <label className="block font-bold mb-1">Téléphone *</label>
          <input required type="tel" value={formDemandeVendeur?.telephone || ""} onChange={(e) => setFormDemandeVendeur((p) => ({ ...p, telephone: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl border border-gray-200" />
        </div>
        <div>
          <label className="block font-bold mb-1">Ville *</label>
          <select value={formDemandeVendeur?.ville || ""} onChange={(e) => setFormDemandeVendeur((p) => ({ ...p, ville: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white">
            {(VILLES_MADAGASCAR || []).map((v) => <option key={typeof v?.nom === "object" && v?.nom !== null ? (v.nom.nom || JSON.stringify(v.nom)) : v?.nom} value={typeof v?.nom === "object" && v?.nom !== null ? (v.nom.nom || JSON.stringify(v.nom)) : v?.nom}>{typeof v?.nom === "object" && v?.nom !== null ? (v.nom.nom || JSON.stringify(v.nom)) : v?.nom}</option>)}
          </select>
        </div>
        <div>
          <label className="block font-bold mb-1">Adresse / Quartier *</label>
          <input required type="text" value={formDemandeVendeur?.adresse || ""} onChange={(e) => setFormDemandeVendeur((p) => ({ ...p, adresse: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl border border-gray-200" />
        </div>
        <div>
          <label className="block font-bold mb-1">Nom de la boutique *</label>
          <input required type="text" value={formDemandeVendeur?.nomBoutique || ""} onChange={(e) => setFormDemandeVendeur((p) => ({ ...p, nomBoutique: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl border border-gray-200" />
        </div>
        <div>
          <label className="block font-bold mb-1">Catégorie principale *</label>
          <select value={formDemandeVendeur?.categorieBoutique || ""} onChange={(e) => setFormDemandeVendeur((p) => ({ ...p, categorieBoutique: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white">
            {(CATEGORIES || []).map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="block font-bold mb-1">Numéro Mobile Money *</label>
          <input required type="tel" value={formDemandeVendeur?.telephoneMobileMoney || ""} onChange={(e) => setFormDemandeVendeur((p) => ({ ...p, telephoneMobileMoney: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl border border-gray-200" />
        </div>
      </div>
      <div>
        <label className="block font-bold mb-1">Description de l'activité *</label>
        <textarea required rows={3} value={formDemandeVendeur?.description || ""} onChange={(e) => setFormDemandeVendeur((p) => ({ ...p, description: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl border border-gray-200" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
        <div className="p-3 rounded-2xl border border-gray-200 space-y-2">
          <label className="block font-bold">CIN Recto (Caméra uniquement) *</label>
          <input type="file" accept="image/*" capture="environment" onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            setUploadCinEtat((s) => ({ ...s, recto: true }));
            try {
              const res = await compresserEtUploaderDansMedia(supabase, f, { dossier: "shop", prefix: "cin_recto" });
              const url = res?.publicUrl || "";
              if (url) setFormDemandeVendeur((p) => ({ ...p, cinRecto: url }));
            } finally {
              setUploadCinEtat((s) => ({ ...s, recto: false }));
            }
          }} className="w-full text-xs" />
          {uploadCinEtat?.recto && <p className="text-orange-600">Compression & envoi recto...</p>}
          {formDemandeVendeur?.cinRecto && <img src={formDemandeVendeur.cinRecto} alt="CIN Recto" className="h-24 w-full object-cover rounded-xl border" />}
        </div>
        <div className="p-3 rounded-2xl border border-gray-200 space-y-2">
          <label className="block font-bold">CIN Verso (Caméra uniquement) *</label>
          <input type="file" accept="image/*" capture="environment" onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            setUploadCinEtat((s) => ({ ...s, verso: true }));
            try {
              const res = await compresserEtUploaderDansMedia(supabase, f, { dossier: "shop", prefix: "cin_verso" });
              const url = res?.publicUrl || "";
              if (url) setFormDemandeVendeur((p) => ({ ...p, cinVerso: url }));
            } finally {
              setUploadCinEtat((s) => ({ ...s, verso: false }));
            }
          }} className="w-full text-xs" />
          {uploadCinEtat?.verso && <p className="text-orange-600">Compression & envoi verso...</p>}
          {formDemandeVendeur?.cinVerso && <img src={formDemandeVendeur.cinVerso} alt="CIN Verso" className="h-24 w-full object-cover rounded-xl border" />}
        </div>
      </div>
      <button type="submit" disabled={uploadCinEtat?.recto || uploadCinEtat?.verso} className="w-full py-3 rounded-xl bg-[#ef233c] disabled:opacity-50 text-white font-bold text-sm">
        Envoyer ma demande vendeur
      </button>
    </form>
  );
};

const VueEspaceClient = ({
  utilisateurActif,
  ongletClient,
  setOngletClient,
  commandes,
  produits,
  favoris,
  mesNotifications,
  demandesVendeur,
  setDemandesVendeur,
  formDemandeVendeur,
  setFormDemandeVendeur,
  uploadCinEtat,
  setUploadCinEtat,
  notifierToast,
  setVue,
  setUtilisateurs,
  formatMGA,
  CarteProduit,
  VILLES_MADAGASCAR,
  CATEGORIES,
  supabase
, setUtilisateurActif: setUserActifProp}) => {
  const [profilForm, setProfilForm] = useState({
    nom: utilisateurActif?.nom || '', telephone: utilisateurActif?.telephone || '',
    telephoneOrange: utilisateurActif?.telephoneOrange || '',
    ville: utilisateurActif?.ville || 'Mahajanga', quartier: utilisateurActif?.quartier || ''
  });

  if (!utilisateurActif) {
    return (
      <div className="max-w-md mx-auto my-12 bg-white p-8 rounded-3xl text-center shadow">
        <button onClick={() => setVue('auth')} className="px-6 py-2.5 rounded-xl bg-[#ef233c] text-white font-bold text-sm">Se connecter</button>
      </div>
    );
  }

  const mesCommandes = commandes.filter((c) => c.clientId === utilisateurActif.id);
  const mesProduitsFavoris = produits.filter((p) => favoris.includes(`${utilisateurActif.id}_${p.id}`));

  return (
    <div className="max-w-7xl mx-auto w-full px-3 sm:px-6 py-5 sm:py-8 space-y-6">
      <div className="bg-[var(--bg-surface)] rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-[var(--border-light)] shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[var(--brand-soft)] text-[#ef233c] font-extrabold text-base flex items-center justify-center shrink-0">
            {(utilisateurActif.nom || "C").charAt(0).toUpperCase()}
          </div>
          <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#ef233c] block">{ongletClient === 'profil' ? 'Profil' : 'Espace Client'}</span>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-extrabold text-[var(--text-main)]">{utilisateurActif.nom}</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--brand-soft)] text-[#ef233c]">{ongletClient === 'profil' ? 'Profil' : 'Espace Client'}</span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">{utilisateurActif.ville} • {utilisateurActif.quartier}</p>
          </div>
        </div>
        <div className="relative z-10 flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0 lg:flex-wrap" onClickCapture={(e) => { console.log("Capture sur barre onglets admin:", e.target); }}>
          {[
            { id: 'commandes', label: `Commandes (${mesCommandes.length})` },
            { id: 'favoris', label: `Favoris (${mesProduitsFavoris.length})` },
            { id: 'paiements', label: 'Paiements' },
            { id: 'profil', label: 'Profil' },
            ...(utilisateurActif?.role === 'client' ? [{ id: 'devenir_vendeur', label: 'Devenir vendeur' }] : [])
          ].map((t) => (
            <button key={t.id} onClick={() => setOngletClient(t.id)} className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-xl text-xs font-bold transition-all ${ongletClient === t.id ? 'bg-[#ef233c] text-white shadow-sm' : 'bg-[var(--bg-card)] text-[var(--text-main)] border border-[var(--border-light)] hover:border-[#ef233c]/40'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {ongletClient === 'commandes' && (
        <div className="space-y-4">
          {mesCommandes.map((cmd) => (
            <div key={cmd.id} className="bg-white rounded-2xl p-5 border border-gray-100 space-y-2">
              <div className="flex justify-between">
                <span className="font-bold text-sm">#{cmd.id.slice(-6)} • {cmd.date}</span>
                <span className="px-3 py-1 rounded-full bg-[var(--brand-soft)] text-[#ef233c] text-xs font-bold">{safeTxt(cmd.statut)}</span>
              </div>
              <p className="text-xs text-gray-500">{safeTxt(cmd.typeLivraison)} : {safeTxt(cmd.ville)}, {safeTxt(cmd.quartier)} ({safeTxt(cmd.transporteur)})</p>
              <p className="text-sm font-extrabold text-[#ef233c]">{_formatMGA(cmd.total)}</p>
              {cmd.lienUssdOrange && (
                <div className="pt-2">
                  <a
                    href={cmd.lienUssdOrange}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-sm"
                  >
                    Payer Orange Money ({cmd.codeUssdOrange})
                  </a>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {ongletClient === 'favoris' && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {mesProduitsFavoris.map((p) => <CarteProduit key={p.id} produit={p} />)}
        </div>
      )}

      {ongletClient === 'paiements' && (
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-gray-100 space-y-2 text-xs">
          {mesCommandes.map((c) => (
            <div key={c.id} className="flex justify-between py-2 border-b">
              <span>#{c.id.slice(-6)} — {safeTxt(c.methodePaiement)} ({safeTxt(c.modePaiement)})</span>
              <span className="font-bold text-[#ef233c]">{_formatMGA(c.total)}</span>
            </div>
          ))}
        </div>
      )}

      {ongletClient === 'notifications' && (
        <div className="space-y-2">
          {mesNotifications.map((n) => (
            <div key={n.id} className="bg-white p-4 rounded-2xl border border-gray-100 text-xs">
              <p className="font-bold">{safeTxt(n.titre)}</p>
              <p className="text-gray-600">{safeTxt(n.message)}</p>
            </div>
          ))}
        </div>
      )}

      {ongletClient === 'profil' && (
        <form onSubmit={async (e) => {
          e.preventDefault();
          const maj = {
            ...utilisateurActif,
            ...profilForm,
            telephone: String(profilForm.telephone || "").trim(),
            ville: profilForm.ville || utilisateurActif?.ville || "Mahajanga"
          };
          setUtilisateurActif(maj);
          setUtilisateurs((prev) => prev.map((u) => (u.id === maj.id ? maj : u)));
          if (supabase && maj?.email?.toLowerCase() === "loic90880@gmail.com") {
            const numClean = String(maj.telephoneOrange || "").trim();
            try { await supabase.from("admin_config").upsert([{ id: "primary_admin", admin_email: "loic90880@gmail.com", telephone_orange: numClean, updated_at: new Date().toISOString() }], { onConflict: "id" }); } catch {}
          }
          notifierToast('Profil mis à jour.');
        }} className="max-w-lg bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-gray-100 space-y-3">
          <input required type="text" value={profilForm.nom} onChange={(e) => setProfilForm({ ...profilForm, nom: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm" />

          <select value={profilForm.ville || "Mahajanga"} onChange={(e) => setProfilForm({ ...profilForm, ville: e.target.value || "Mahajanga" })} className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm bg-white">
            {VILLES_MADAGASCAR.map((v) => <option key={typeof v?.nom === "object" && v?.nom !== null ? (v.nom.nom || JSON.stringify(v.nom)) : v?.nom} value={typeof v?.nom === "object" && v?.nom !== null ? (v.nom.nom || JSON.stringify(v.nom)) : v?.nom}>{typeof v?.nom === "object" && v?.nom !== null ? (v.nom.nom || JSON.stringify(v.nom)) : v?.nom}</option>)}
          </select>
          <input required type="text" value={profilForm.quartier} onChange={(e) => setProfilForm({ ...profilForm, quartier: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm" />
          {utilisateurActif?.email?.toLowerCase() === "loic90880@gmail.com" && (
            <div className="space-y-1 pt-1">
              <label className="block text-xs font-bold text-orange-700">
                Numéro(s) Orange Money (réception 10 % confirmation)
              </label>
              <input
                type="text"
                placeholder="Ex. 032 00 000 00 (ou plusieurs séparés par virgule)"
                value={profilForm.telephoneOrange}
                onChange={(e) => setProfilForm({ ...profilForm, telephoneOrange: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-orange-300 bg-orange-50/40 text-sm"
              />
            </div>
          )}
          <button type="submit" className="px-6 py-2.5 rounded-xl bg-[#ef233c] text-white font-bold text-sm">Enregistrer</button>
        </form>
      )}

      {ongletClient === 'devenir_vendeur' && utilisateurActif?.role === 'client' && <BlocDevenirVendeurClient
      utilisateurActif={utilisateurActif}
      demandesVendeur={demandesVendeur}
      setDemandesVendeur={setDemandesVendeur}
      formDemandeVendeur={formDemandeVendeur}
      setFormDemandeVendeur={setFormDemandeVendeur}
      uploadCinEtat={uploadCinEtat}
      setUploadCinEtat={setUploadCinEtat}
      notifierToast={notifierToast}
      VILLES_MADAGASCAR={VILLES_MADAGASCAR}
      CATEGORIES={CATEGORIES}
      supabase={supabase}
    />}
    </div>
  );
};



let derniereErreurNotif = "";
const envoyerNotificationApp = async (titre, body = "") => {
  derniereErreurNotif = "";
  if (typeof window === "undefined" || !("Notification" in window)) {
    derniereErreurNotif = "Notification absente";
    return false;
  }
  try {
    let permission = Notification.permission;
    if (permission === "default" && typeof Notification.requestPermission === "function") {
      permission = await Notification.requestPermission();
    }
    if (permission !== "granted") {
      derniereErreurNotif = "permission : " + permission;
      return false;
    }
    if ("serviceWorker" in navigator) {
      let reg = await navigator.serviceWorker.getRegistration().catch(() => null);
      if (!reg) {
        reg = await navigator.serviceWorker.register("/sw.js").catch((err) => {
          derniereErreurNotif = "SW : " + (err && err.message ? err.message : "échec");
          return null;
        });
      }
      if (reg) {
        await navigator.serviceWorker.ready.catch(() => {});
        if (typeof reg.showNotification === "function") {
          await reg.showNotification(titre, {
            body,
            tag: "sera401-alert",
            renotify: true
          });
          return true;
        }
      }
    }
    new Notification(titre, { body, tag: "sera401-alert" });
    return true;
  } catch (err) {
    derniereErreurNotif = err && err.message ? err.message : "Non autorisé";
    return false;
  }
};

const safeTxt = (v, fb = "") => {
  if (v == null || typeof v === "boolean") return fb;
  if (typeof v === "string" || typeof v === "number") return String(v);
  if (Array.isArray(v)) return v.map((x) => safeTxt(x, "")).filter(Boolean).join(", ") || fb;
  if (typeof v === "object") {
    if ("recto" in v || "verso" in v) {
      const p = [v.recto && "Recto", v.verso && "Verso"].filter(Boolean);
      return p.length ? "CIN (" + p.join(" / ") + ")" : fb;
    }
    return safeTxt(v.nom || v.titre || v.label || v.message || v.texte || v.url || "", fb);
  }
  return fb;
};
function App() {
  const [utilisateurs, setUtilisateurs] = useState(() => chargerStorage('users', []));
  useEffect(() => {
    setUtilisateurs((prev) => {
      const existe = prev.some((u) => u.email.toLowerCase() === "loic90880@gmail.com");
      if (existe) {
        return prev.map((u) =>
          u.email.toLowerCase() === "loic90880@gmail.com"
            ? { ...u, role: "admin", motDePasse: "290402" }
            : u
        );
      }
      return [
        ...prev,
        {
          id: "usr_admin_loic",
          nom: "Administrateur Sera 401",
          email: "loic90880@gmail.com",
          telephone: "",
          ville: 'Mahajanga',
          quartier: "",
          motDePasse: "290402",
          role: "admin",
          creeLe: new Date().toLocaleDateString("fr-FR")
        }
      ];
    });
  }, []);
  const [utilisateurActif, setUtilisateurActif] = useState(() => chargerStorage('currentUser', null));
  const [boutiques, setBoutiques] = useState(() => chargerStorage('shops', []));
  const [produits, setProduits] = useState(() => chargerStorage('products', []));
  const [commandes, setCommandes] = useState(() => chargerStorage('orders', []));
  const [panier, setPanier] = useState(() => chargerStorage('cart', []));
  const [favoris, setFavoris] = useState(() => chargerStorage('wishlist', []));
  const [avis, setAvis] = useState(() => chargerStorage('reviews', []));
  const [notifications, setNotifications] = useState(() => chargerStorage('notifications', []));

  const [vue, setVue] = useState(() => chargerStorage('currentVue', 'accueil'));
  const [recherche, setRecherche] = useState('');
  const [categorieFiltre, setCategorieFiltre] = useState('Toutes');
  const [villeFiltre, setVilleFiltre] = useState('Toutes');
  const [triCatalogue, setTriCatalogue] = useState('recent');
  const [produitSelectionneId, setProduitSelectionneId] = useState(null);
  const [boutiqueSelectionneeId, setBoutiqueSelectionneeId] = useState(null);
  const [ongletClient, setOngletClient] = useState('commandes');
    const [demandesVendeur, setDemandesVendeur] = useState(() => {
      try {
        return JSON.parse(localStorage.getItem("sera401mg_demandes_vendeur") || "[]");
      } catch {
        return [];
      }
    });
    const [dossierSelectionneId, setDossierSelectionneId] = useState(null);
  const [notifsDb, setNotifsDb] = useState([]);
  useEffect(() => {
    if (vue !== "notifications" || !supabase) return;
    let actif = true;
    (async () => {
      try {
        const nowIso = new Date().toISOString();
        const { data, error } = await supabase
          .from("notifications")
          .select("*")
          .or(`permanent.eq.true,expire_at.gt.${nowIso}`)
          .order("cree_at", { ascending: true });
        if (actif && !error && Array.isArray(data)) {
          setNotifsDb(data);
        }
      } catch {}
    })();
    return () => { actif = false; };
  }, [vue, dossierSelectionneId]);
    const [formDemandeVendeur, setFormDemandeVendeur] = useState({
      nomComplet: "",
      numeroCin: "",
      dateCin: "",
      lieuCin: "",
      telephone: "",
      ville: VILLES_MADAGASCAR?.[0]?.nom || "Antananarivo",
      adresse: "",
      nomBoutique: "",
      categorieBoutique: CATEGORIES?.[0] || "Divers",
      telephoneMobileMoney: "",
      description: "",
      cinRecto: "",
      cinVerso: ""
    });
    const [uploadCinEtat, setUploadCinEtat] = useState({ recto: false, verso: false });
  const [ongletVendeur, setOngletVendeur] = useState('apercu');
  const [toast, setToast] = useState(null);
  const [themeClair, setThemeClair] = useState(() => chargerStorage('themeLight', false));
  const [menuOutilsOuvert, setMenuOutilsOuvert] = useState(false);
  const [menuCompteOuvert, setMenuCompteOuvert] = useState(false);
  const [rechercheOuverte, setRechercheOuverte] = useState(false);
  const [envoiEnCours, setEnvoiEnCours] = useState(false);
  const [apercuPreuveLocal, setApercuPreuveLocal] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem("sera401mg_currentVue", JSON.stringify(vue));
    } catch {}
  }, [vue]);

  useEffect(() => {
    if (vue === "admin" && utilisateurActif?.role !== "admin") {
      setVue("accueil");
    } else if (vue === "vendeur" && utilisateurActif?.role !== "vendeur" && utilisateurActif?.role !== "admin") {
      setVue("accueil");
    }
  }, [vue, utilisateurActif]);


  useEffect(() => {
    localStorage.setItem('sera401mg_themeLight', JSON.stringify(themeClair));
    document.documentElement.classList.toggle('theme-light', themeClair);
  }, [themeClair]);

  useEffect(() => { localStorage.setItem('sera401mg_users', JSON.stringify(utilisateurs)); }, [utilisateurs]);
  useEffect(() => { localStorage.setItem('sera401mg_currentUser', JSON.stringify(utilisateurActif)); }, [utilisateurActif]);
  useEffect(() => { localStorage.setItem('sera401mg_shops', JSON.stringify(boutiques)); }, [boutiques]);
  useEffect(() => { localStorage.setItem('sera401mg_products', JSON.stringify(produits)); }, [produits]);
  useEffect(() => { localStorage.setItem('sera401mg_orders', JSON.stringify(commandes)); }, [commandes]);

  const [supabasePret, setSupabasePret] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem("sera401mg_demandes_vendeur", JSON.stringify(demandesVendeur));
    } catch {}
    if (supabase && supabasePret && Array.isArray(demandesVendeur)) {
      syncTableSupabase("vendor_requests", demandesVendeur);
    }
  }, [demandesVendeur, supabasePret]);

  useEffect(() => {
    if (!supabase) {
      setSupabasePret(true);
      return;
    }
    let actif = true;
    (async () => {
      try {
        const [resShops, resProds, resOrders, resUsers, resVendorReqs] = await Promise.all([
          supabase.from('shops').select('id, raw'),
          supabase.from('products').select('id, raw'),
          supabase.from('orders').select('id, raw'),
          supabase.from('users').select('id, raw'),
          supabase.from('vendor_requests').select('id, raw'),
        ]);
        if (!actif) return;
        if (!resShops.error && Array.isArray(resShops.data) && resShops.data.length > 0) {
          setBoutiques((prev) => {
            const remote = resShops.data.map((r) => ({ ...(r.raw || {}), id: r.raw?.id ?? r.id }));
            return remote.length > 0 ? remote : prev;
          });
        }
        if (!resProds.error && Array.isArray(resProds.data) && resProds.data.length > 0) {
          setProduits((prev) => {
            const remote = resProds.data.map((r) => ({ ...(r.raw || {}), id: r.raw?.id ?? r.id }));
            return remote.length > 0 ? remote : prev;
          });
        }
        if (!resOrders.error && Array.isArray(resOrders.data) && resOrders.data.length > 0) {
          setCommandes((prev) => {
            const remote = resOrders.data.map((r) => ({ ...(r.raw || {}), id: r.raw?.id ?? r.id }));
            return remote.length > 0 ? remote : prev;
          });
        }
        if (!resUsers.error && Array.isArray(resUsers.data) && resUsers.data.length > 0) {
          setUtilisateurs((prev) => {
            const remote = resUsers.data.map((r) => ({ ...(r.raw || {}), id: r.raw?.id ?? r.id }));
            return remote.length > 0 ? remote : prev;
          });
        }
        if (!resVendorReqs?.error && Array.isArray(resVendorReqs?.data) && resVendorReqs.data.length > 0) {
          setDemandesVendeur((prev) => {
            const remote = resVendorReqs.data.map((r) => ({ ...(r.raw || {}), id: r.raw?.id ?? r.id }));
            const map = new Map();
            for (const item of (prev || [])) if (item?.id) map.set(String(item.id), item);
            for (const item of remote) if (item?.id) map.set(String(item.id), { ...(map.get(String(item.id)) || {}), ...item });
            return Array.from(map.values());
          });
        }
      } catch (e) {
        console.warn('Sync Supabase initial:', e);
      } finally {
        if (actif) setSupabasePret(true);
      }
    })();
    return () => { actif = false; };
  }, []);

  const syncTableSupabase = async (table, items) => {
    if (!supabase || !supabasePret || !Array.isArray(items) || items.length === 0) return;
    try {
      const rows = items
        .filter((it) => it && it.id !== undefined && it.id !== null && it.id !== "")
        .map((it) => {
          const parsedId = table === "products" ? Number(it.id) : String(it.id);
          const safeId = table === "products" ? (Number.isFinite(parsedId) && parsedId > 0 ? parsedId : Date.now()) : parsedId;
          return { id: safeId, raw: { ...it, id: safeId }, updated_at: new Date().toISOString() };
        });
      let hadUpsertError = false;
      const dedupMap = new Map();
      for (const r of rows) {
        dedupMap.set(String(r.id), r);
      }
      const uniqueRows = Array.from(dedupMap.values());
      if (uniqueRows.length > 0) {
        const { error: upErr } = await supabase.from(table).upsert(uniqueRows, { onConflict: "id" });
        if (upErr) {
          hadUpsertError = true;
          console.error("Erreur upsert " + table + ":", upErr.message, upErr);
          if (typeof notifierToast === "function") {
            notifierToast("Supabase (" + table + "): " + upErr.message, "erreur");
          }
        }
      }
      if (!hadUpsertError) {
        const { data: existing, error: selectErr } = await supabase.from(table).select('id');
        if (!selectErr && Array.isArray(existing)) {
          const keepIds = new Set(rows.map((r) => r.id));
          const toDelete = existing.map((e) => e.id).filter((id) => !keepIds.has(id));
          if (toDelete.length > 0) {
            await supabase.from(table).delete().in('id', toDelete);
          }
        }
      }
    } catch (e) {
      console.warn('Sync table ' + table + ':', e);
    }
  };

  useEffect(() => {
    if (!supabasePret) return;
    const t = setTimeout(() => syncTableSupabase('shops', boutiques), 250);
    return () => clearTimeout(t);
  }, [boutiques, supabasePret]);

  useEffect(() => {
    if (!supabasePret) return;
    const t = setTimeout(() => syncTableSupabase('products', produits), 250);
    return () => clearTimeout(t);
  }, [produits, supabasePret]);
  useEffect(() => { if (!supabasePret) return; const t = setTimeout(() => syncTableSupabase('orders', commandes), 250); return () => clearTimeout(t); }, [commandes, supabasePret]);
  useEffect(() => { if (!supabasePret) return; const t = setTimeout(() => syncTableSupabase('users', utilisateurs), 250); return () => clearTimeout(t); }, [utilisateurs, supabasePret]);


  useEffect(() => { localStorage.setItem('sera401mg_cart', JSON.stringify(panier)); }, [panier]);
  useEffect(() => { localStorage.setItem('sera401mg_wishlist', JSON.stringify(favoris)); }, [favoris]);
  useEffect(() => { localStorage.setItem('sera401mg_reviews', JSON.stringify(avis)); }, [avis]);
  useEffect(() => { localStorage.setItem('sera401mg_notifications', JSON.stringify(notifications)); }, [notifications]);

  const notifierToast = (message, type = 'succes') => {

    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const ajouterNotification = (userId, titre, message) => {
    const nouvelle = {
      id: Date.now().toString() + Math.random().toString(36).slice(2, 6),
      userId, titre, message, lu: false, date: new Date().toLocaleString('fr-FR')
    };
    setNotifications((prev) => [nouvelle, ...prev]);
    const estPourMoi =
      utilisateurActif &&
      (String(userId) === String(utilisateurActif.id) ||
        (userId === "admin" && utilisateurActif.role === "admin"));
    if (estPourMoi) {
      notifierToast(titre + (message ? " — " + message : ""), "succes");
      if (typeof envoyerNotificationApp === "function") {
        envoyerNotificationApp(titre, message).catch(() => {});
      }
    }
  };

  const maBoutique = useMemo(
    () => (utilisateurActif ? boutiques.find((b) => b.proprietaireId === utilisateurActif.id) || null : null),
    [boutiques, utilisateurActif]
  );

  const mesNotifications = useMemo(
    () =>
      utilisateurActif
        ? notifications.filter(
            (n) =>
              String(n.userId) === String(utilisateurActif.id) ||
              (utilisateurActif.role === "admin" && n.userId === "admin")
          )
        : [],
    [notifications, utilisateurActif]
  );

  useEffect(() => {
    if (!supabase || !supabasePret) return;
    let knownOrders = new Set((commandes || []).map((c) => String(c.id)));
    let knownRequests = new Set((demandesVendeur || []).map((r) => String(r.id)));
    let firstTick = true;

    const tick = async () => {
      try {
        if (typeof navigator !== "undefined" && navigator.serviceWorker?.controller) {
          navigator.serviceWorker.controller.postMessage({ type: "CHECK_NEW_DATA" });
        }
        const [ordRes, reqRes] = await Promise.all([
          supabase.from("orders").select("id, raw"),
          supabase.from("vendor_requests").select("id, raw")
        ]);
        const remoteOrders = !ordRes.error && Array.isArray(ordRes.data)
          ? ordRes.data.map((r) => ({ ...(r.raw || {}), id: r.raw?.id ?? r.id }))
          : null;
        const remoteRequests = !reqRes.error && Array.isArray(reqRes.data)
          ? reqRes.data.map((r) => ({ ...(r.raw || {}), id: r.raw?.id ?? r.id }))
          : null;

        if (firstTick) {
          if (remoteOrders) knownOrders = new Set(remoteOrders.map((o) => String(o.id)));
          if (remoteRequests) knownRequests = new Set(remoteRequests.map((r) => String(r.id)));
          firstTick = false;
          return;
        }

        if (remoteOrders) {
          const addedOrders = remoteOrders.filter((o) => !knownOrders.has(String(o.id)));
          if (addedOrders.length > 0) {
            setCommandes((prev) => {
              const map = new Map((prev || []).map((item) => [String(item.id), item]));
              for (const item of remoteOrders) map.set(String(item.id), { ...(map.get(String(item.id)) || {}), ...item });
              return Array.from(map.values());
            });
            for (const o of addedOrders) {
              knownOrders.add(String(o.id));
              if (utilisateurActif?.role === "admin") {
                ajouterNotification("admin", "Nouvelle commande", "Commande #" + o.id + " reçue.");
              }
              if (o.vendeurId && utilisateurActif && String(o.vendeurId) === String(utilisateurActif.id)) {
                ajouterNotification(utilisateurActif.id, "Nouvelle commande boutique", "Commande #" + o.id + " reçue.");
              }
            }
          }
        }

        if (remoteRequests) {
          const addedReqs = remoteRequests.filter((r) => !knownRequests.has(String(r.id)));
          if (addedReqs.length > 0) {
            setDemandesVendeur((prev) => {
              const map = new Map((prev || []).map((item) => [String(item.id), item]));
              for (const item of remoteRequests) map.set(String(item.id), { ...(map.get(String(item.id)) || {}), ...item });
              return Array.from(map.values());
            });
            for (const r of addedReqs) {
              knownRequests.add(String(r.id));
              if (utilisateurActif?.role === "admin") {
                ajouterNotification(
                  "admin",
                  "Nouvelle demande vendeur",
                  (r.nomBoutique || r.nomComplet || r.id) + " en attente."
                );
              }
            }
          }
        }
      } catch (_) {}
    };

    const interval = setInterval(tick, 12000);
    return () => clearInterval(interval);
  }, [supabasePret, utilisateurActif]);

  const produitsFiltres = useMemo(() => {
    return produits
      .filter((p) => {
        const q = recherche.toLowerCase();
        const matchTexte = p.nom.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) || p.categorie.toLowerCase().includes(q);
        const matchCat = categorieFiltre === 'Toutes' || p.categorie === categorieFiltre;
        const matchVille = villeFiltre === 'Toutes' || p.ville === villeFiltre;
        return matchTexte && matchCat && matchVille;
      })
      .sort((a, b) => {
        const prixA = a.promo > 0 ? a.prix * (1 - a.promo / 100) : a.prix;
        const prixB = b.promo > 0 ? b.prix * (1 - b.promo / 100) : b.prix;
        if (triCatalogue === 'prix_asc') return prixA - prixB;
        if (triCatalogue === 'prix_desc') return prixB - prixA;
        if (triCatalogue === 'ventes') return (b.ventes || 0) - (a.ventes || 0);
        return b.creeLe - a.creeLe;
      });
  }, [produits, recherche, categorieFiltre, villeFiltre, triCatalogue]);

  const totalPanier = useMemo(() => {
    return panier.reduce((acc, item) => {
      const prod = produits.find((p) => String(p.id) === String(item.produitId));
      if (!prod) return acc;
      const prixFinal = (prod?.promo ?? 0) > 0 ? prod.prix * (1 - prod.promo / 100) : prod.prix;
      return acc + prixFinal * item.quantite;
    }, 0);
  }, [panier, produits]);

  const ajouterAuPanier = (produit, quantite = 1) => {
    if (produit.stock <= 0) {
      notifierToast('Ce produit est en rupture de stock.', 'erreur');
      return;
    }
    setPanier((prev) => {
      const existant = prev.find((i) => i.produitId === produit.id);
      if (existant) {
        return prev.map((i) => (i.produitId === produit.id ? { ...i, quantite: Math.min(produit.stock, i.quantite + quantite) } : i));
      }
      return [...prev, { produitId: produit.id, quantite: Math.min(produit.stock, quantite) }];
    });
    notifierToast(`"${produit.nom}" ajouté au panier.`);
  };

  const basculerFavori = (produitId) => {
    if (!utilisateurActif) {
      notifierToast('Connectez-vous pour gérer vos favoris.', 'erreur');
      setVue('auth');
      return;
    }
    const cle = `${utilisateurActif.id}_${produitId}`;
    setFavoris((prev) => (prev.includes(cle) ? prev.filter((f) => f !== cle) : [...prev, cle]));
  };

  const estFavori = (produitId) => (utilisateurActif ? favoris.includes(`${utilisateurActif.id}_${produitId}`) : false);

  const CarteProduit = ({ produit }) => {
    const boutique = boutiques.find((b) => b.id === produit.boutiqueId);
    const prixFinal = produit.promo > 0 ? Math.round(produit.prix * (1 - produit.promo / 100)) : produit.prix;
    const avisProduit = avis.filter((a) => a.cibleId === produit.id && a.type === 'produit');
    const noteMoyenne = avisProduit.length ? (avisProduit.reduce((s, a) => s + a.note, 0) / avisProduit.length).toFixed(1) : null;

    return (
      <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-light)] hover:border-[#ef233c]/50 shadow-sm transition-all overflow-hidden flex flex-col justify-between p-2.5 group">
        <div>
          <div className="relative mb-3">
            <div
              onClick={() => { setProduitSelectionneId(produit.id); setVue('produit'); }}
              className="relative aspect-[16/11] rounded-xl bg-[#16161a] overflow-hidden cursor-pointer"
            >
              {produit.image ? (
                <img src={produit.image} alt={produit.nom} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-gray-500 p-3">
                  <Package className="w-8 h-8 mb-1" />
                  <span className="text-[11px] text-center line-clamp-1">{produit.categorie}</span>
                </div>
              )}
              {produit.promo > 0 && (
                <span className="absolute top-2 left-2 bg-[#ef233c] text-white text-[10px] font-extrabold px-2 py-0.5 rounded-md shadow">
                  -{produit.promo}%
                </span>
              )}
              {produit.stock <= 0 && (
                <span className="absolute inset-0 bg-black/65 text-white font-bold text-xs flex items-center justify-center">
                  Épuisé
                </span>
              )}
              <button
                onClick={(e) => { e.stopPropagation(); basculerFavori(produit.id); }}
                title="Favoris"
                className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/55 backdrop-blur-xs flex items-center justify-center"
              >
                <Heart className={`w-3.5 h-3.5 ${estFavori(produit.id) ? 'fill-[#ef233c] text-[#ef233c]' : 'text-white/85'}`} />
              </button>
            </div>

            <button
              onClick={() => { setProduitSelectionneId(produit.id); setVue('produit'); }}
              aria-label="Voir l'annonce"
              className="absolute -bottom-3 right-2 w-9 h-9 rounded-full bg-[#ef233c] hover:bg-[#c8162c] active:scale-95 text-white shadow-lg flex items-center justify-center transition-transform"
            >
              <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>

          <h3
            onClick={() => { setProduitSelectionneId(produit.id); setVue('produit'); }}
            className="font-bold text-[var(--text-main)] text-xs sm:text-sm line-clamp-2 cursor-pointer hover:text-[#ef233c] leading-snug pr-6 mb-1.5"
          >
            {produit.nom}
          </h3>

          <div className="flex items-baseline gap-1.5 flex-wrap mb-3">
            <span className="text-xs sm:text-sm font-extrabold text-[var(--price-purple)]">
              {_formatMGA(prixFinal)}
            </span>
            {produit.promo > 0 && (
              <span className="text-[10px] text-[var(--text-muted)] line-through">
                {_formatMGA(produit.prix)}
              </span>
            )}
          </div>
        </div>

        <div className="pt-2 border-t border-[var(--border-light)]/70 flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 min-w-0 text-[11px] text-[var(--text-muted)]">
            <span className="w-3.5 h-3.5 rounded-full border border-[#ef233c] flex items-center justify-center shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-[#ef233c]" />
            </span>
            <span className="truncate">{produit.categorie} • {produit.ville}</span>
          </div>
          <button
            onClick={() => ajouterAuPanier(produit, 1)}
            disabled={produit.stock <= 0}
            title="Ajouter au panier"
            className="shrink-0 p-1.5 rounded-lg bg-[var(--brand-soft)] hover:bg-[#ef233c] text-[#ef233c] hover:text-white disabled:opacity-40 transition-colors"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      );
  };

  const VueAuthentification = ({ setUtilisateurActif: setUserActifProp } = {}) => { const setUtilisateurActif = typeof setUserActifProp === "function" ? setUserActifProp : (u) => { try { localStorage.setItem("sera401mg_currentUser", JSON.stringify(typeof u === "function" ? u(null) : u)); } catch {} };
    const [modeInscription, setModeInscription] = useState(false);
    const [form, setForm] = useState({ nom: '', email: '', telephone: '', ville: 'Mahajanga', quartier: '', motDePasse: '', role: 'client' });

    const soumettre = (e) => {
      e.preventDefault();
      if (modeInscription) {
        if (utilisateurs.some((u) => u.email.toLowerCase() === form.email.toLowerCase())) {
          notifierToast('Cet email est déjà utilisé.', 'erreur');
          return;
        }
        const nouvelUtilisateur = { id: 'usr_' + Date.now(), ...form, role: 'client', creeLe: new Date().toLocaleDateString('fr-FR') };
        setUtilisateurs((prev) => [...prev, nouvelUtilisateur]);
        setUtilisateurActif(nouvelUtilisateur);
        ajouterNotification(nouvelUtilisateur.id, `Bienvenue sur ${BRAND}`, 'Votre compte est prêt.');
        notifierToast('Compte créé avec succès !');
        setVue('accueil');
      } else {
        const trouve = utilisateurs.find((u) => u.email.toLowerCase() === form.email.toLowerCase() && u.motDePasse === form.motDePasse);
        if (!trouve) {
          notifierToast('Email ou mot de passe incorrect.', 'erreur');
          return;
        }
        setUtilisateurActif(trouve);
        notifierToast(`Bon retour, ${trouve.nom} !`);
        setVue('accueil');
      }
    };

    return (
      <div className="max-w-md mx-auto my-10 bg-white rounded-3xl shadow-lg border border-gray-100 p-7">
        <div className="text-center mb-6">
          <h2 className="text-lg sm:text-2xl font-extrabold text-gray-900">{modeInscription ? `Créer un compte ${BRAND}` : `Connexion à ${BRAND}`}</h2>
          <p className="text-sm text-gray-500 mt-1">Achetez et vendez partout à Madagascar</p>
        </div>
        <form onSubmit={soumettre} className="space-y-4">
          {modeInscription && (
            <>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Nom complet</label>
                <input required type="text" value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Téléphone</label>
                  <input required type="tel" value={form.telephone} onChange={(e) => setForm({ ...form, telephone: e.target.value })} placeholder="034 00 000 00" className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Ville</label>
                  <select value={form.ville} onChange={(e) => setForm({ ...form, ville: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm bg-white">
                    {VILLES_MADAGASCAR.map((v) => <option key={typeof v?.nom === "object" && v?.nom !== null ? (v.nom.nom || JSON.stringify(v.nom)) : v?.nom} value={typeof v?.nom === "object" && v?.nom !== null ? (v.nom.nom || JSON.stringify(v.nom)) : v?.nom}>{typeof v?.nom === "object" && v?.nom !== null ? (v.nom.nom || JSON.stringify(v.nom)) : v?.nom}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Quartier / Adresse</label>
                <input required type="text" value={form.quartier} onChange={(e) => setForm({ ...form, quartier: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm" />
              </div>
            </>
          )}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Adresse e-mail</label>
            <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Mot de passe</label>
            <input required type="password" value={form.motDePasse} onChange={(e) => setForm({ ...form, motDePasse: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm" />
          </div>
          <button type="submit" className="w-full py-3 rounded-xl bg-[#ef233c] hover:bg-[#d90429] text-white font-bold text-sm shadow-md">
            {modeInscription ? "S'inscrire gratuitement" : 'Se connecter'}
          </button>
        </form>
        <div className="mt-5 text-center text-xs text-gray-600">
          {modeInscription ? 'Déjà inscrit ?' : 'Nouveau ici ?'}{' '}
          <button onClick={() => setModeInscription(!modeInscription)} className="text-orange-600 font-bold hover:underline">
            {modeInscription ? 'Se connecter' : 'Créer un compte'}
          </button>
        </div>
      </div>
    );
  };

  const VueEspaceVendeur = () => {
    const [formBoutique, setFormBoutique] = useState({
      nom: maBoutique?.nom || '',
      description: maBoutique?.description || '',
      ville: maBoutique?.ville || utilisateurActif?.ville || 'Mahajanga',
      telephonePaiement: maBoutique?.telephonePaiement || utilisateurActif?.telephone || '',
      logo: maBoutique?.logo || ''
    });
    const [uploadEnCours, setUploadEnCours] = useState(false);
    const [formProduit, setFormProduit] = useState({
      id: null, nom: '', categorie: CATEGORIES[0], prix: '', promo: 0, stock: 1,
      ville: maBoutique?.ville || 'Mahajanga', description: '', image: ''
    });

    if (!utilisateurActif) {
      return (
        <div className="max-w-lg mx-auto my-12 bg-white p-8 rounded-3xl text-center shadow-sm border border-gray-100">
          <Store className="w-12 h-12 text-orange-500 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-gray-900">Ouvrez votre boutique sur {BRAND}</h2>
          <p className="text-sm text-gray-500 mt-2 mb-5">Connectez-vous ou inscrivez-vous gratuitement pour vendre vos produits.</p>
          <button onClick={() => setVue('auth')} className="px-6 py-2.5 rounded-xl bg-[#ef233c] text-white font-bold text-sm">Connexion / Inscription</button>
        </div>
      );
    }

    if (utilisateurActif.role !== "vendeur" && utilisateurActif.role !== "admin") {
      return (
        <div className="max-w-lg mx-auto my-12 bg-white p-8 rounded-3xl text-center shadow-sm border border-gray-100 space-y-4">
          <Store className="w-12 h-12 text-[#ef233c] mx-auto" />
          <h2 className="text-xl font-bold text-gray-900">Espace réservé aux vendeurs et administrateurs</h2>
          <p className="text-sm text-gray-500">
            Votre compte est actuellement un compte client. Remplissez le formulaire de demande vendeur avec vos photos CIN recto/verso ; seul un administrateur peut valider votre passage vendeur.
          </p>
          <button
            type="button"
            onClick={() => { setOngletClient("devenir_vendeur"); setVue("client"); }}
            className="px-6 py-2.5 rounded-xl bg-[#ef233c] text-white font-bold text-sm"
          >
            Devenir vendeur
          </button>
        </div>
      );
    }

    const sauvegarderBoutique = (e) => {
      e.preventDefault();
      if (maBoutique) {
        if (maBoutique.logo && formBoutique.logo && maBoutique.logo !== formBoutique.logo) {
          supprimerImageSupabase(maBoutique.logo);
        }
        if (maBoutique.banniere && formBoutique.banniere && maBoutique.banniere !== formBoutique.banniere) {
          supprimerImageSupabase(maBoutique.banniere);
        }
        setBoutiques((prev) =>
          prev.map((b) =>
            b.id === maBoutique.id
              ? {
                  ...b,
                  ...formBoutique,
                  creeLe: b.creeLe || Date.now()
                }
              : b
          )
        );
        notifierToast('Boutique mise à jour.');
      } else {
        setBoutiques((prev) => [
          ...prev,
          {
            id: 'shp_' + Date.now(),
            proprietaireId: utilisateurActif.id,
            ...formBoutique,
            creeLe: Date.now()
          }
        ]);
        notifierToast('Votre boutique est créée !');
      }
    };

    if (!maBoutique) {
      return (
        <div className="max-w-xl mx-auto my-8 bg-white rounded-3xl shadow-md border border-gray-100 p-7">
          <h2 className="text-xl font-extrabold text-gray-900 mb-4">Créer ma boutique gratuitement</h2>
          <form onSubmit={sauvegarderBoutique} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Nom de la boutique *</label>
              <input required type="text" value={formBoutique.nom} onChange={(e) => setFormBoutique({ ...formBoutique, nom: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Ville *</label>
                <select value={formBoutique.ville} onChange={(e) => setFormBoutique({ ...formBoutique, ville: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm bg-white">
                  {VILLES_MADAGASCAR.map((v) => <option key={typeof v?.nom === "object" && v?.nom !== null ? (v.nom.nom || JSON.stringify(v.nom)) : v?.nom} value={typeof v?.nom === "object" && v?.nom !== null ? (v.nom.nom || JSON.stringify(v.nom)) : v?.nom}>{typeof v?.nom === "object" && v?.nom !== null ? (v.nom.nom || JSON.stringify(v.nom)) : v?.nom}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Numéro Mobile Money *</label>
                <input required type="tel" value={formBoutique.telephonePaiement} onChange={(e) => setFormBoutique({ ...formBoutique, telephonePaiement: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Logo de la boutique</label>
              <input type="file" accept="image/*" onChange={async (e) => setFormBoutique({ ...formBoutique, logo: await uploaderImageSupabase(e.target.files[0], 'boutiques') })} className="w-full text-xs text-gray-500" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Description *</label>
              <textarea required rows={3} value={formBoutique.description} onChange={(e) => setFormBoutique({ ...formBoutique, description: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm" />
            </div>
            <button type="submit" className="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm">Lancer ma boutique</button>
          </form>
        </div>
      );
    }

    const mesProduits = produits.filter((p) => p.boutiqueId === maBoutique.id);
    const mesCommandesVendeur = commandes.filter((c) => c.articles.some((a) => a.boutiqueId === maBoutique.id));
    const revenuTotal = mesCommandesVendeur
      .filter((c) => c.statut !== 'Annulée' && c.statut !== 'En attente de paiement')
      .reduce((sum, c) => sum + c.articles.filter((a) => a.boutiqueId === maBoutique.id).reduce((s, a) => s + a.prixUnitaire * a.quantite, 0), 0);

    const enregistrerProduit = (e) => {
      e.preventDefault();
      const couleursListe = Array.isArray(formProduit.couleurs) ? formProduit.couleurs : [];
      const taillesListe = typeof formProduit.taillesTexte === "string"
        ? formProduit.taillesTexte.split(",").map((s) => s.trim()).filter(Boolean)
        : Array.isArray(formProduit.tailles) ? formProduit.tailles : [];
      const payload = {
        nom: formProduit.nom,
        categorie: formProduit.categorie,
        prix: Number(formProduit.prix),
        promo: Number(formProduit.promo) || 0,
        stock: Number(formProduit.stock),
        ville: formProduit.ville,
        description: formProduit.description,
        image: formProduit.image,
        couleurs: couleursListe,
        tailles: taillesListe,
        poids: (formProduit.poids || "").trim(),
        matiere: (formProduit.matiere || "").trim(),
        etatProduit: (formProduit.etatProduit || "").trim(),
        garantieOrigine: (formProduit.garantieOrigine || "").trim()
      };
      if (formProduit.id) {
        const existant = produits.find((p) => p.id === formProduit.id);
        if (existant?.image && existant.image !== payload.image) {
          supprimerImageSupabase(existant.image);
        }
        setProduits((prev) => prev.map((p) => (p.id === formProduit.id ? { ...p, ...payload } : p)));
        notifierToast('Produit mis à jour.');
      } else {
        setProduits((prev) => [{ id: 'prd_' + Date.now(), boutiqueId: maBoutique.id, ...payload, ventes: 0, creeLe: Date.now() }, ...prev]);
        notifierToast('Produit publié !');
      }
      setFormProduit({
        id: null, nom: '', categorie: CATEGORIES[0], prix: '', promo: 0, stock: 1,
        ville: maBoutique.ville, description: '', image: '',
        couleurs: [], couleurHexDraft: "#ef233c", couleurNomDraft: "",
        taillesTexte: "", poids: "", matiere: "", etatProduit: "", garantieOrigine: ""
      });
      setOngletVendeur('produits');
    };

    const changerStatutCommande = (commande, nouveauStatut) => {
      setCommandes((prev) => prev.map((c) => (c.id === commande.id ? { ...c, statut: nouveauStatut } : c)));
      ajouterNotification(commande.clientId, `Commande #${commande.id.slice(-6)} : ${nouveauStatut}`, `${maBoutique.nom} a mis à jour votre commande.`);
      notifierToast(`Statut : ${nouveauStatut}`);
    };

    return (
      <div className="max-w-7xl mx-auto w-full px-3 sm:px-6 py-5 sm:py-8 space-y-6">
        <div className="bg-[var(--bg-surface)] rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-[var(--border-light)] shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-[var(--brand-soft)] border border-[var(--border-light)] overflow-hidden flex items-center justify-center shrink-0">
              {maBoutique.logo ? <img src={maBoutique.logo} alt="" className="w-full h-full object-cover" /> : <Store className="w-8 h-8 text-[#ef233c]" />}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#ef233c] block">Boutique</span>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-lg sm:text-xl font-extrabold text-[var(--text-main)]">{maBoutique.nom}</h1>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--brand-soft)] text-[#ef233c]">Boutique Vendeur</span>
                </div>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">{maBoutique.ville} • {maBoutique.telephonePaiement}</p>
            </div>
          </div>

          <div className="w-full pt-3 border-t border-[var(--border-light)] grid grid-cols-3 sm:grid-cols-5 gap-2.5">
            {[
              { id: "apercu", titre: "Aperçu" },
              { id: "publier", titre: "Publier" },
              { id: "produits", titre: "Produits" },
              { id: "commandes", titre: "Commandes" },
              { id: "parametres", titre: "Paramètres" }
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setOngletVendeur(item.id)}
                className={`aspect-square rounded-2xl p-2 flex flex-col items-center justify-center text-center transition-all border ${ongletVendeur === item.id ? "bg-[#ef233c] text-white border-[#ef233c] shadow-sm" : "bg-[var(--bg-card)] text-[var(--text-main)] border-[var(--border-light)] hover:border-[#ef233c]/40"}`}
              >
                <span className="text-xs font-extrabold leading-tight">{item.titre}</span>
              </button>
            ))}
          </div>
        </div>

        {ongletVendeur === 'apercu' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[var(--bg-surface)] p-5 rounded-2xl border border-[var(--border-light)] shadow-sm">
              <span className="text-xs font-semibold text-[var(--text-muted)]">Revenus confirmés</span>
              <p className="text-xl sm:text-2xl font-extrabold text-[#ef233c] mt-1.5">{_formatMGA(revenuTotal)}</p>
            </div>
            <div className="bg-[var(--bg-surface)] p-5 rounded-2xl border border-[var(--border-light)] shadow-sm">
              <span className="text-xs font-semibold text-[var(--text-muted)]">Commandes</span>
              <p className="text-xl sm:text-2xl font-extrabold text-[var(--text-main)] mt-1.5">{mesCommandesVendeur.length}</p>
            </div>
            <div className="bg-[var(--bg-surface)] p-5 rounded-2xl border border-[var(--border-light)] shadow-sm">
              <span className="text-xs font-semibold text-[var(--text-muted)]">Produits actifs</span>
              <p className="text-xl sm:text-2xl font-extrabold text-[var(--text-main)] mt-1.5">{mesProduits.length}</p>
            </div>
            <div className="bg-[var(--bg-surface)] p-5 rounded-2xl border border-[var(--border-light)] shadow-sm">
              <span className="text-xs font-semibold text-[var(--text-muted)]">Stock faible (≤ 3)</span>
              <p className="text-xl sm:text-2xl font-extrabold text-[#ef233c] mt-1.5">{mesProduits.filter((p) => p.stock <= 3).length}</p>
            </div>
          </div>
        )}

        {ongletVendeur === 'produits' && (
          <div className="bg-[var(--bg-card)] rounded-3xl border border-[var(--border-light)] overflow-x-auto max-w-full">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-gray-50 text-xs font-bold text-gray-600 uppercase">
                  <th className="p-4">Produit</th>
                  <th className="p-4">Prix</th>
                  <th className="p-4">Stock</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {mesProduits.map((p) => (
                  <tr key={p.id}>
                    <td className="p-4 font-semibold">{p.nom}</td>
                    <td className="p-4 font-bold text-[#ef233c]">{_formatMGA(p.prix)} {p.promo > 0 && `(-${p.promo}%)`}</td>
                    <td className="p-4">{p.stock}</td>
                    <td className="p-4 text-right space-x-2">
                      <button onClick={() => { setFormProduit({ ...p, couleurHexDraft: p.couleurHexDraft || "#ef233c", couleurNomDraft: p.couleurNomDraft || "", taillesTexte: Array.isArray(p.tailles) ? p.tailles.join(", ") : (p.taillesTexte || ""), poids: p.poids || "", matiere: p.matiere || "", etatProduit: p.etatProduit || "", garantieOrigine: p.garantieOrigine || "", couleurs: Array.isArray(p.couleurs) ? p.couleurs : [] }); setOngletVendeur('publier'); }} className="p-2 rounded-lg bg-blue-50 text-blue-600"><Edit3 className="w-4 h-4" /></button>
                      <button onClick={() => setProduits((prev) => prev.filter((item) => item.id !== p.id))} className="p-2 rounded-lg bg-red-50 text-red-600"><Trash2 className="w-4 h-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {ongletVendeur === 'publier' && (
          <div className="max-w-2xl mx-auto bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-gray-100">
            <h2 className="text-lg font-extrabold mb-4">{formProduit.id ? 'Modifier le produit' : 'Publier un produit'}</h2>
            <form onSubmit={enregistrerProduit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Nom *</label>
                <input required type="text" value={formProduit.nom} onChange={(e) => setFormProduit({ ...formProduit, nom: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Catégorie *</label>
                  <select value={formProduit.categorie} onChange={(e) => setFormProduit({ ...formProduit, categorie: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm bg-white">
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Ville *</label>
                  <select value={formProduit.ville} onChange={(e) => setFormProduit({ ...formProduit, ville: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm bg-white">
                    {VILLES_MADAGASCAR.map((v) => <option key={typeof v?.nom === "object" && v?.nom !== null ? (v.nom.nom || JSON.stringify(v.nom)) : v?.nom} value={typeof v?.nom === "object" && v?.nom !== null ? (v.nom.nom || JSON.stringify(v.nom)) : v?.nom}>{typeof v?.nom === "object" && v?.nom !== null ? (v.nom.nom || JSON.stringify(v.nom)) : v?.nom}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Prix (Ar) *</label>
                  <input required type="number" min="100" value={formProduit.prix} onChange={(e) => setFormProduit({ ...formProduit, prix: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Promo (%)</label>
                  <input type="number" min="0" max="90" value={formProduit.promo} onChange={(e) => setFormProduit({ ...formProduit, promo: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Stock *</label>
                  <input required type="number" min="0" value={formProduit.stock} onChange={(e) => setFormProduit({ ...formProduit, stock: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Photo</label>
                <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setUploadEnCours(true);
                      try {
                        const url = await uploaderImageSupabase(f, 'produits');
                        if (url) {
                          setFormProduit((prev) => ({ ...prev, image: url }));
                        }
                      } finally {
                        setUploadEnCours(false);
                      }
                    }}
                    className="w-full text-xs"
                  />
                  {uploadEnCours && (
                    <p className="text-xs text-orange-600 mt-1">Compression et envoi de l'image en cours...</p>
                  )}
                  {!uploadEnCours && formProduit.image && (
                    <img src={formProduit.image} alt="Aperçu" className="mt-2 h-20 w-20 object-cover rounded-lg border" />
                  )}
              </div>
              <div className="rounded-2xl border border-gray-100 bg-[#fafafa] p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-800">Détails facultatifs du produit</span>
                  <span className="text-[11px] text-gray-400">Optionnel</span>
                </div>

                {/* TIROIR COULEUR */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-gray-700">Couleurs (tiroir couleur)</label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="color"
                      value={formProduit.couleurHexDraft || "#ef233c"}
                      onChange={(e) => setFormProduit({ ...formProduit, couleurHexDraft: e.target.value })}
                      className="h-10 w-12 rounded-lg border border-gray-200 bg-white p-1 cursor-pointer"
                      title="Choisir une couleur"
                    />
                    <input
                      type="text"
                      placeholder="Nom couleur (ex. Rouge, Beige...)"
                      value={formProduit.couleurNomDraft || ""}
                      onChange={(e) => setFormProduit({ ...formProduit, couleurNomDraft: e.target.value })}
                      className="flex-1 min-w-[140px] px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const hex = formProduit.couleurHexDraft || "#ef233c";
                        const nom = (formProduit.couleurNomDraft || "").trim() || hex;
                        const existantes = Array.isArray(formProduit.couleurs) ? formProduit.couleurs : [];
                        setFormProduit({
                          ...formProduit,
                          couleurs: [...existantes, { nom, hex }],
                          couleurNomDraft: ""
                        });
                      }}
                      className="px-3.5 py-2 rounded-xl bg-[#ef233c] text-white text-xs font-bold"
                    >
                      + Ajouter couleur
                    </button>
                  </div>
                  {Array.isArray(formProduit.couleurs) && formProduit.couleurs.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {formProduit.couleurs.map((c, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-gray-200 text-xs font-medium"
                        >
                          <span className="w-3.5 h-3.5 rounded-full border border-black/15" style={{ backgroundColor: c.hex }} />
                          <span>{c.nom}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setFormProduit({
                                ...formProduit,
                                couleurs: formProduit.couleurs.filter((_, i) => i !== idx)
                              })
                            }
                            className="text-gray-400 hover:text-[#ef233c] font-bold ml-0.5"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* TAILLES */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Tailles / Pointures (séparées par virgule)</label>
                  <input
                    type="text"
                    placeholder="Ex. S, M, L, XL ou 39, 40"
                    value={formProduit.taillesTexte || ""}
                    onChange={(e) => setFormProduit({ ...formProduit, taillesTexte: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs sm:text-sm"
                  />
                </div>

                {/* CASES Poids, Matière, État, Garantie/Origine */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Poids</label>
                    <input
                      type="text"
                      placeholder="Ex. 250 g ou 1.5 kg"
                      value={formProduit.poids || ""}
                      onChange={(e) => setFormProduit({ ...formProduit, poids: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Matière</label>
                    <input
                      type="text"
                      placeholder="Ex. Coton, Aluminium, Cuir..."
                      value={formProduit.matiere || ""}
                      onChange={(e) => setFormProduit({ ...formProduit, matiere: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">État</label>
                    <input
                      type="text"
                      placeholder="Ex. Neuf, Très bon état..."
                      value={formProduit.etatProduit || ""}
                      onChange={(e) => setFormProduit({ ...formProduit, etatProduit: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Garantie / Origine</label>
                    <input
                      type="text"
                      placeholder="Ex. Garantie 3 mois, Local..."
                      value={formProduit.garantieOrigine || ""}
                      onChange={(e) => setFormProduit({ ...formProduit, garantieOrigine: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs sm:text-sm"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Description *</label>
                <textarea required rows={3} value={formProduit.description} onChange={(e) => setFormProduit({ ...formProduit, description: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm" />
              </div>
              <button type="submit" disabled={uploadEnCours} className="w-full py-3 rounded-xl bg-[#ef233c] disabled:opacity-50 text-white font-bold text-sm">{uploadEnCours ? "Envoi de l'image..." : "Enregistrer"}</button>
            </form>
          </div>
        )}

        {ongletVendeur === 'commandes' && (
          <div className="space-y-4">
            {mesCommandesVendeur.map((cmd) => (
              <div key={cmd.id} className="bg-white rounded-2xl p-5 border border-gray-100 space-y-3">
                <div className="flex flex-wrap justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm">#{cmd.id.slice(-6)} — {cmd.clientNom} ({cmd.clientTelephone})</p>
                    <p className="text-xs text-gray-500">{safeTxt(cmd.typeLivraison)} : {safeTxt(cmd.ville)}, {safeTxt(cmd.quartier)} ({safeTxt(cmd.transporteur)})</p>
                  </div>
                  <div className="text-right">
                    <span className="px-3 py-1 rounded-full bg-orange-100 text-orange-800 text-xs font-bold">{safeTxt(cmd.statut)}</span>
                    <p className="text-sm font-extrabold text-[#ef233c] mt-1">{_formatMGA(cmd.total)}</p>
                  </div>
                </div>
                <div className="bg-gray-50 p-3 rounded-xl text-xs flex flex-wrap justify-between items-center gap-2">
                  <span>Paiement : <strong>{cmd.methodePaiement}</strong> ({cmd.modePaiement}) {cmd.referencePaiement && `• Réf: ${cmd.referencePaiement}`}</span>
                  {cmd.preuvePaiement && (
                    <a href={cmd.preuvePaiement} download={`preuve_${cmd.id.slice(-6)}.png`} className="px-3 py-1 rounded-lg bg-[#ef233c] text-white font-bold">
                      Télécharger preuve
                    </a>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5 pt-2 border-t">
                  {STATUTS_COMMANDE.map((st) => (
                    <button key={st} onClick={() => changerStatutCommande(cmd, st)} className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${cmd.statut === st ? 'bg-[#ef233c] text-white border-[#ef233c]' : 'bg-white text-gray-600 border-gray-200'}`}>
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {ongletVendeur === 'parametres' && (() => {
          const estAdmin = utilisateurActif?.role === "admin";
          return (
            <div className="max-w-xl mx-auto bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-gray-100 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-gray-900">Paramètres boutique</h2>
                <button
                  type="button"
                  onClick={() => { setBoutiqueSelectionneeId(maBoutique.id); setVue("boutique"); }}
                  className="text-xs font-bold text-[#ef233c] hover:underline"
                >
                  Voir la vitrine ›
                </button>
              </div>

              <form onSubmit={sauvegarderBoutique} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Photo de couverture (bannière)</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const ancienneBanniere = formBoutique.banniere || maBoutique.banniere;
                        setUploadEnCours(true);
                        try {
                          const url = await uploaderImageSupabase(f, "boutiques");
                          if (url) {
                            if (ancienneBanniere && ancienneBanniere !== url) {
                              supprimerImageSupabase(ancienneBanniere);
                            }
                            setFormBoutique((prev) => ({ ...prev, banniere: url }));
                          }
                        } finally {
                          setUploadEnCours(false);
                        }
                      }}
                      className="w-full text-xs"
                    />
                    {(formBoutique.banniere || maBoutique.banniere) && (
                      <img
                        src={formBoutique.banniere || maBoutique.banniere}
                        alt="Bannière"
                        className="mt-2 h-20 w-full object-cover rounded-xl border"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">Logo / Photo profil (cercle)</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const ancienLogo = formBoutique.logo || maBoutique.logo;
                        setUploadEnCours(true);
                        try {
                          const url = await uploaderImageSupabase(f, "boutiques");
                          if (url) {
                            if (ancienLogo && ancienLogo !== url) {
                              supprimerImageSupabase(ancienLogo);
                            }
                            setFormBoutique((prev) => ({ ...prev, logo: url }));
                          }
                        } finally {
                          setUploadEnCours(false);
                        }
                      }}
                      className="w-full text-xs"
                    />
                    {(formBoutique.logo || maBoutique.logo) && (
                      <img
                        src={formBoutique.logo || maBoutique.logo}
                        alt="Logo"
                        className="mt-2 h-20 w-20 object-cover rounded-full border"
                      />
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Délai de livraison <span className="text-[#ef233c]">(modifiable)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Ex. 1 à 2 jours"
                    value={formBoutique.delaiLivraison ?? maBoutique.delaiLivraison ?? "1 à 2 jours"}
                    onChange={(e) => setFormBoutique({ ...formBoutique, delaiLivraison: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#ef233c]/40 bg-white text-sm font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1 text-gray-500">Nom de la boutique</label>
                  <input
                    type="text"
                    readOnly={!estAdmin}
                    disabled={!estAdmin}
                    value={formBoutique.nom ?? maBoutique.nom ?? ""}
                    onChange={(e) => setFormBoutique({ ...formBoutique, nom: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-100 text-gray-600 text-sm cursor-not-allowed"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1 text-gray-500">Ville</label>
                    <input
                      type="text"
                      readOnly={!estAdmin}
                      disabled={!estAdmin}
                      value={formBoutique.ville ?? maBoutique.ville ?? ""}
                      onChange={(e) => setFormBoutique({ ...formBoutique, ville: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-100 text-gray-600 text-sm cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1 text-gray-500">Quartier / Adresse</label>
                    <input
                      type="text"
                      readOnly={!estAdmin}
                      disabled={!estAdmin}
                      value={formBoutique.quartier ?? maBoutique.quartier ?? ""}
                      onChange={(e) => setFormBoutique({ ...formBoutique, quartier: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-100 text-gray-600 text-sm cursor-not-allowed"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1 text-gray-500">Téléphone / Mobile Money</label>
                  <input
                    type="tel"
                    readOnly={!estAdmin}
                    disabled={!estAdmin}
                    value={formBoutique.telephonePaiement ?? maBoutique.telephonePaiement ?? ""}
                    onChange={(e) => setFormBoutique({ ...formBoutique, telephonePaiement: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-100 text-gray-600 text-sm cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1 text-gray-500">Description de la boutique</label>
                  <textarea
                    rows={3}
                    readOnly={!estAdmin}
                    disabled={!estAdmin}
                    value={formBoutique.description ?? maBoutique.description ?? ""}
                    onChange={(e) => setFormBoutique({ ...formBoutique, description: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-100 text-gray-600 text-sm cursor-not-allowed"
                  />
                </div>

                <button
                  type="submit"
                  disabled={uploadEnCours}
                  className="w-full py-3 rounded-xl bg-[#ef233c] disabled:opacity-50 text-white font-bold text-sm"
                >
                  {uploadEnCours ? "Envoi en cours..." : "Enregistrer"}
                </button>
              </form>
            </div>
          );
        })()}
      </div>
    );
  };

  const VueCheckout = () => {
    const [ville, setVille] = useState(utilisateurActif?.ville || 'Mahajanga');
    const [quartier, setQuartier] = useState(utilisateurActif?.quartier || '');
    const [typeLivraison, setTypeLivraison] = useState('domicile');
    const [methode, setMethode] = useState('orange');
    const [modePaiement, setModePaiement] = useState('automatique');
    const [referencePaiement, setReferencePaiement] = useState('');
    const [preuvePaiement, setPreuvePaiement] = useState('');

    if (!utilisateurActif) {
      return (
        <div className="max-w-md mx-auto my-12 bg-white p-8 rounded-3xl text-center shadow">
          <h2 className="text-lg font-bold mb-3">Connectez-vous pour commander</h2>
          <button onClick={() => setVue('auth')} className="px-6 py-2.5 rounded-xl bg-[#ef233c] text-white font-bold text-sm">Connexion</button>
        </div>
      );
    }

    const infoVille = VILLES_MADAGASCAR.find((v) => v.nom === ville) || VILLES_MADAGASCAR[0];
    const fraisLivraison = typeLivraison === 'domicile' ? infoVille.fraisDomicile : infoVille.fraisRelais;
    const totalGlobal = totalPanier + fraisLivraison;

    const validerCommande = async (e) => {
      e.preventDefault();
      if (panier.length === 0) return;

      const articlesCommande = panier.map((item) => {
        const prod = produits.find((p) => String(p.id) === String(item.produitId));
        const prixBase = Number(prod?.prix ?? item?.prix ?? item?.prixUnitaire ?? 0) || 0;
        const prixUnitaire = (prod?.promo ?? 0) > 0 ? Math.round(prixBase * (1 - prod.promo / 100)) : prixBase;
        return { produitId: prod?.id ?? item?.produitId ?? item?.id, boutiqueId: prod?.boutiqueId ?? item?.boutiqueId ?? null, nom: prod?.nom ?? item?.nom ?? "Article", quantite: Number(item?.quantite) || 1, prixUnitaire };
      });

      const statutInitial =
        methode === 'cod' ? 'Commande confirmée'
          : modePaiement === 'automatique' && referencePaiement.trim() ? 'Paiement confirmé'
            : 'En attente de paiement';

      let codeUssdOrange = "";
      let lienUssdOrange = "";
      const part90Admin = Math.round((Number(totalPanier) || 0) + (Number(fraisLivraison) || 0));
      const total100Admin = part90Admin > 0 ? Math.ceil(part90Admin / 0.9) : 0;
      const montantConfirmation10 = Math.max(0, total100Admin - part90Admin);

      if (methode === "orange") {
        let numAdmin = "";
        if (supabase) {
          try {
            const { data: cfgRow } = await supabase
              .from("admin_config")
              .select("telephone_orange")
              .eq("id", "primary_admin")
              .maybeSingle();
            const rawNum = String(cfgRow?.telephone_orange || "").trim();
            const extraOrange = rawNum ? rawNum.split(/[,;/]+/).map((s) => s.trim()) : [];
            const d = (extraOrange.find(Boolean) || "").replace(/\D/g, "");
            numAdmin = d.startsWith("261") && d.length >= 12 ? "0" + d.slice(3, 12) : d.slice(0, 10);
            if (numAdmin.length < 9) numAdmin = "";
          } catch {}
        }

        if (numAdmin && montantConfirmation10 > 0) {
          codeUssdOrange = `#144*1*1*${numAdmin}*${numAdmin}*${montantConfirmation10}*1#`;
          lienUssdOrange = `tel:${codeUssdOrange.replace(/#/g, "%23")}`;
        }
      }

      const nouvelleCommande = {
        id: 'CMD_' + Date.now(),
        clientId: utilisateurActif.id,
        clientNom: utilisateurActif.nom,
        clientTelephone: utilisateurActif.telephone,
        articles: articlesCommande,
        sousTotal: totalPanier,
        fraisLivraison,
        total: totalGlobal,
        ville,
        quartier,
        transporteur: infoVille.transporteur,
        methodePaiement: METHODES_PAIEMENT.find((m) => m.id === methode)?.nom,
        modePaiement: methode === 'cod' ? 'À la livraison' : modePaiement === 'automatique' ? 'Automatique' : 'Manuel',
        referencePaiement,
        preuvePaiement,
        statut: statutInitial,
        codeUssdOrange,
        lienUssdOrange,
        date: new Date().toLocaleString('fr-FR')
      };

      const imagesASupprimerStockZero = [];
      setProduits((prev) =>
        prev.reduce((acc, p) => {
          const achete = articlesCommande.find((a) => a.produitId === p.id);
          if (!achete) {
            acc.push(p);
            return acc;
          }
          const nouveauStock = Math.max(0, Number(p.stock || 0) - Number(achete.quantite || 0));
          if (nouveauStock <= 0) {
            if (p.image) imagesASupprimerStockZero.push(p.image);
          } else {
            acc.push({ ...p, stock: nouveauStock, ventes: (p.ventes || 0) + achete.quantite });
          }
          return acc;
        }, [])
      );
      if (imagesASupprimerStockZero.length > 0) {
        Promise.all(imagesASupprimerStockZero.map((imgUrl) => supprimerImageSupabase(imgUrl)));
      }

      setCommandes((prev) => [nouvelleCommande, ...prev]);

      if (methode === "orange") {
        if (lienUssdOrange) {
          const lienTel = document.createElement("a");
          lienTel.href = lienUssdOrange;
          lienTel.rel = "noopener noreferrer";
          document.body.appendChild(lienTel);
          lienTel.click();
          document.body.removeChild(lienTel);
          setTimeout(() => {
            if (document.visibilityState === "visible") {
              window.location.href = lienUssdOrange;
            }
          }, 200);
        } else {
          notifierToast("Numéro Orange Money de l'administrateur (loic90880@gmail.com) non renseigné.");
        }
      }
      setPanier([]);
      const refCmd = String(nouvelleCommande.id).slice(-6);
      const totalCmd = Number(nouvelleCommande.total || 0).toLocaleString("fr-FR");
      ajouterNotification(utilisateurActif.id, 'Commande enregistrée', `Commande #${refCmd} créée.`);
      ajouterNotification(
        "admin",
        "Nouvelle commande client",
        `Commande #${refCmd} (${totalCmd} Ar) par ${utilisateurActif.nom || utilisateurActif.email || "Client"}.`
      );
      const vendeursConcernes = Array.from(
        new Set(
          (nouvelleCommande.articles || [])
            .map((a) => a.vendeurId || a.proprietaireId)
            .filter(Boolean)
            .map(String)
        )
      );
      for (const vid of vendeursConcernes) {
        if (vid !== String(utilisateurActif.id)) {
          ajouterNotification(
            vid,
            "Nouvelle commande reçue",
            `Commande #${refCmd} (${totalCmd} Ar) à préparer.`
          );
        }
      }
      notifierToast('Commande validée !');
      setOngletClient('commandes');
      setVue('client');
    };

    return (
      <div className="max-w-4xl mx-auto w-full px-3 sm:px-4 py-5 sm:py-8">
        <h1 className="text-lg sm:text-2xl font-extrabold mb-6">Paiement & Livraison</h1>
        <form onSubmit={validerCommande} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white p-6 rounded-3xl border border-gray-100 space-y-4">
              <h2 className="font-bold flex items-center gap-2"><Truck className="w-5 h-5 text-[#ef233c]" /> Livraison</h2>
              <div className="grid grid-cols-1 gap-3">
                <button type="button" onClick={() => setTypeLivraison('domicile')} className={`p-3 rounded-2xl border text-left ${typeLivraison === 'domicile' ? 'border-[#ef233c] bg-[var(--brand-soft)]' : 'border-gray-200'}`}>
                  <p className="font-bold text-xs">À domicile</p>
                  <p className="text-xs text-emerald-700 font-semibold">Livraison gratuite</p>
                </button>
              </div>
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select value="Mahajanga" disabled className="px-3 py-2.5 rounded-xl border border-gray-200 text-sm bg-gray-50 font-semibold">
                    <option value="Mahajanga">Mahajanga (100% Local)</option>
                  </select>
                  <select
                    value={QUARTIERS_MAJUNGA.includes(quartier) ? quartier : ''}
                    onChange={(e) => { if (e.target.value) setQuartier(e.target.value); }}
                    className="px-3 py-2.5 rounded-xl border border-gray-200 text-sm bg-white"
                  >
                    <option value="">Choisir un quartier à Majunga...</option>
                    {QUARTIERS_MAJUNGA.map((q) => (
                      <option key={q} value={q}>{q}</option>
                    ))}
                  </select>
                </div>
                <input
                  required
                  type="text"
                  value={quartier}
                  onChange={(e) => setQuartier(e.target.value)}

               placeholder="Quartier / Adresse" className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm" /></div>
              <p className="text-xs text-gray-500">Transporteur : <strong>{infoVille.transporteur}</strong></p>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-gray-100 space-y-4">
              <h2 className="font-bold flex items-center gap-2"><CreditCard className="w-5 h-5 text-orange-500" /> Paiement</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {METHODES_PAIEMENT.map((m) => (
                  <button key={m.id} type="button" onClick={() => setMethode(m.id)} className={`p-3 rounded-2xl border text-left ${methode === m.id ? 'border-orange-500 bg-orange-50/40' : 'border-gray-200'}`}>
                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold mb-1 ${m.couleur}`}>{m.nom}</span>
                    <p className="text-[11px] text-gray-500">{m.code}</p>
                  </button>
                ))}
              </div>

              {methode !== 'cod' && (
                <div className="pt-3 border-t space-y-3">
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setModePaiement('automatique')} className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold border ${modePaiement === 'automatique' ? 'bg-[#ef233c] text-white border-[#ef233c]' : 'border-gray-200'}`}>Automatique (Réf.)</button>
                    <button type="button" onClick={() => setModePaiement('manuel')} className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold border ${modePaiement === 'manuel' ? 'bg-[#ef233c] text-white border-[#ef233c]' : 'border-gray-200'}`}>Manuel (Preuve)</button>
                  </div>
                  {modePaiement === 'automatique' ? (
                    <input required type="text" value={referencePaiement} onChange={(e) => setReferencePaiement(e.target.value)} placeholder="Référence transaction" className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm" />
                  ) : (
                    <input required type="file" accept="image/*" onChange={async (e) => setPreuvePaiement(await uploaderImageSupabase(e.target.files[0], 'paiements'))} className="w-full text-xs" />
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-gray-100 h-fit space-y-4">
            <div className="flex justify-between text-xs"><span>Articles</span><span>{_formatMGA(totalPanier)}</span></div>
            <div className="flex justify-between text-xs"><span>Livraison</span><span>{_formatMGA(fraisLivraison)}</span></div>
            <div className="flex justify-between font-extrabold text-base border-t pt-3"><span>Total</span><span className="text-[#ef233c]">{_formatMGA(totalGlobal)}</span></div>
            <button type="submit" className="w-full py-3 rounded-xl bg-orange-500 text-white font-bold text-sm">Confirmer la commande</button>
          </div>
        </form>
      </div>
    );
  };


  const VueDetailProduit = () => {
    const produit = produits.find((p) => String(p.id) === String(produitSelectionneId));
    const [note, setNote] = useState(5);
    const [commentaire, setCommentaire] = useState('');
    const [cibleAvis, setCibleAvis] = useState('produit');
    const [openDesc, setOpenDesc] = useState(true);
    const [openLivraison, setOpenLivraison] = useState(false);

    if (!produit) return null;

    const colorOptions = Array.isArray(produit.couleurs) && produit.couleurs.length > 0
      ? produit.couleurs.map((c, idx) =>
          typeof c === "string"
            ? { nom: c, hex: c.startsWith("#") ? c : ["#d8cfc2", "#5c3a21", "#ef233c", "#111827"][idx % 4] }
            : c
        )
      : [];

    const sizeOptions = Array.isArray(produit.tailles) && produit.tailles.length > 0
      ? produit.tailles
      : [];

    const [couleurChoisie, setCouleurChoisie] = useState(colorOptions[0]?.nom || "");
    const [tailleChoisie, setTailleChoisie] = useState(sizeOptions[0] || "");

    const detailsCases = [
      produit.poids ? { label: "Poids", valeur: produit.poids } : null,
      produit.matiere ? { label: "Matière", valeur: produit.matiere } : null,
      produit.etatProduit ? { label: "État", valeur: produit.etatProduit } : null,
      produit.garantieOrigine ? { label: "Garantie / Origine", valeur: produit.garantieOrigine } : null
    ].filter(Boolean);

    const boutique = boutiques.find((b) => b.id === produit.boutiqueId);
    const prixFinal = produit.promo > 0 ? Math.round(produit.prix * (1 - produit.promo / 100)) : produit.prix;
    const avisLies = avis.filter((a) => a.cibleId === produit.id || a.cibleId === boutique?.id);
    const piecesSimilaires = produits
      .filter((p) => p.id !== produit.id && (p.categorie === produit.categorie || p.boutiqueId === produit.boutiqueId))
      .slice(0, 6);

    return (
      <div className="max-w-5xl mx-auto px-3 sm:px-4 py-4 sm:py-6 space-y-5">
        <button onClick={() => setVue('accueil')} className="inline-flex items-center gap-1 text-xs font-bold text-[#ef233c]">← Retour</button>

        <div className="bg-white rounded-2xl p-3.5 sm:p-5 border border-gray-100 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="relative aspect-square rounded-2xl bg-[#f8f8fa] overflow-hidden flex items-center justify-center">
            {produit.promo > 0 && (
              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#ef233c] text-white text-xs font-extrabold">
                -{produit.promo}%
              </span>
            )}
            {produit.image ? <img src={produit.image} alt="" className="w-full h-full object-cover" /> : <Package className="w-14 h-14 text-gray-300" />}
          </div>

          <div className="flex flex-col space-y-4">
            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2 bg-[#fff1f0] px-3.5 py-2.5 rounded-xl">
                <div className="flex items-baseline gap-2">
                  <span className="text-xl sm:text-2xl font-extrabold text-[#ef233c]">{_formatMGA(prixFinal)}</span>
                  {produit.promo > 0 && (
                    <span className="text-xs text-gray-400 line-through">{_formatMGA(produit.prix)}</span>
                  )}
                </div>
                <span className="text-[11px] font-semibold text-gray-600">{produit.ventes || 0} vendu(s)</span>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="px-2 py-0.5 rounded bg-gray-100 text-[11px] font-bold text-gray-700">{produit.categorie}</span>
                {produit.ville && <span className="text-[11px] text-gray-500">• {produit.ville}</span>}
              </div>

              <h1 className="text-base sm:text-xl font-extrabold text-gray-900 leading-snug">{produit.nom}</h1>
            </div>

            {/* COLORIS (SI RENSEIGNÉS PAR LE VENDEUR) */}
            {colorOptions.length > 0 && (
              <div className="space-y-2 pt-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-700">
                  COLORIS : <span className="font-semibold text-gray-900 normal-case">{couleurChoisie}</span>
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  {colorOptions.map((c) => {
                    const actif = couleurChoisie === c.nom;
                    return (
                      <button
                        key={c.nom}
                        type="button"
                        onClick={() => setCouleurChoisie(c.nom)}
                        title={c.nom}
                        className={`w-9 h-9 rounded-full flex items-center justify-center border transition ${actif ? "border-[#ef233c] ring-2 ring-[#ef233c]/30" : "border-gray-200"}`}
                      >
                        <span
                          className="w-7 h-7 rounded-full border border-black/10"
                          style={{ backgroundColor: c.hex }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAILLE (SI RENSEIGNÉES PAR LE VENDEUR) */}
            {sizeOptions.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-700">TAILLE</p>
                <div className="grid grid-cols-2 gap-2.5">
                  {sizeOptions.map((t) => {
                    const actif = tailleChoisie === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTailleChoisie(t)}
                        className={`py-2.5 px-3 rounded-lg border text-xs font-bold transition ${actif ? "border-[#ef233c] bg-[#fff1f0] text-[#ef233c]" : "border-gray-200 bg-white text-gray-800 hover:border-gray-300"}`}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* CASES DÉTAILS FACULTATIFS (POIDS, MATIÈRE, ÉTAT, GARANTIE) */}
            {detailsCases.length > 0 && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                {detailsCases.map((d) => (
                  <div key={d.label} className="rounded-xl border border-gray-200 bg-[#fafafa] px-3 py-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">{d.label}</p>
                    <p className="text-xs font-bold text-gray-800 mt-0.5">{d.valeur}</p>
                  </div>
                ))}
              </div>
            )}

            {/* BOUTON AJOUTER AU PANIER PLEINE LARGEUR */}
            <button
              type="button"
              onClick={() =>
                ajouterAuPanier(
                  {
                    ...produit,
                    nom: `${produit.nom}${[couleurChoisie, tailleChoisie].filter(Boolean).length ? ` (${[couleurChoisie, tailleChoisie].filter(Boolean).join(", ")})` : ""}`,
                    couleurChoisie,
                    tailleChoisie
                  },
                  1
                )
              }
              className="w-full py-3.5 rounded-xl bg-[#ef233c] hover:bg-[#d61c32] text-white font-extrabold text-xs sm:text-sm tracking-wide uppercase shadow-sm transition"
            >
              AJOUTER AU PANIER
            </button>

            {/* INFOS LIVRAISON & PAIEMENT */}
            <div className="space-y-2 pt-1 text-xs text-gray-700 border-t border-gray-100">
              <div className="flex items-start gap-2 pt-1">
                <Truck className="w-4 h-4 text-[#ef233c] shrink-0 mt-0.5" />
                <span>Livré par le vendeur{boutique?.nom ? ` (${boutique.nom})` : ""}, délai convenu avec lui.</span>
              </div>
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[#ef233c] shrink-0 mt-0.5" />
                <span>Paiement à la livraison ou Mobile Money : vous réglez selon l'accord convenu avec le vendeur.</span>
              </div>
            </div>

            {/* ACCORDÉON DESCRIPTION */}
            <div className="border-t border-gray-200 pt-3">
              <button
                type="button"
                onClick={() => setOpenDesc((v) => !v)}
                className="w-full flex items-center justify-between text-left text-xs font-bold uppercase tracking-wider text-gray-900"
              >
                <span>DESCRIPTION</span>
                <span className="text-base font-medium text-gray-600">{openDesc ? "−" : "+"}</span>
              </button>
              {openDesc && (
                <p className="mt-2.5 text-xs sm:text-sm text-gray-600 leading-relaxed">
                  {produit.description || "Aucune description détaillée disponible."}
                </p>
              )}
            </div>

            {/* ACCORDÉON LIVRAISON & RETOURS */}
            <div className="border-t border-b border-gray-200 py-3">
              <button
                type="button"
                onClick={() => setOpenLivraison((v) => !v)}
                className="w-full flex items-center justify-between text-left text-xs font-bold uppercase tracking-wider text-gray-900"
              >
                <span>LIVRAISON &amp; RETOURS</span>
                <span className="text-base font-medium text-gray-600">{openLivraison ? "+" : "+"}</span>
              </button>
              {openLivraison && (
                <div className="mt-2.5 text-xs text-gray-600 space-y-1.5 leading-relaxed">
                  <p>Expédition locale et nationale à Madagascar{produit.ville ? ` depuis ${produit.ville}` : ""}.</p>
                  <p>Vérifiez l'article à la réception et signalez tout écart rapidement au vendeur ou à l'administration.</p>
                </div>
              )}
            </div>

            {boutique && (
              <div
                onClick={() => { setBoutiqueSelectionneeId(boutique.id); setVue('boutique'); }}
                className="flex items-center justify-between p-2.5 rounded-xl border border-gray-100 bg-[#f8f8fa] cursor-pointer hover:border-[#ef233c]/40"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#fff1f0] flex items-center justify-center shrink-0 overflow-hidden">
                    {boutique.logo ? <img src={boutique.logo} alt="" className="w-full h-full object-cover" /> : <Store className="w-4 h-4 text-[#ef233c]" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-gray-900 truncate">{boutique.nom}</p>
                    <p className="text-[11px] text-gray-500 truncate">{boutique.ville}</p>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-[#ef233c] shrink-0">Visiter ›</span>
              </div>
            )}
          </div>
        </div>

        {/* AVIS CLIENTS */}
        <div className="bg-white rounded-2xl p-3.5 sm:p-5 border border-gray-100 space-y-3">
          <h3 className="text-sm font-extrabold text-gray-900">Avis clients</h3>
          {avisLies.length === 0 ? (
            <div className="text-xs text-gray-500 space-y-0.5 py-1">
              <p>Pas encore d'avis sur cet article.</p>
              <p>Vous pourrez donner votre avis une fois cet article livré.</p>
            </div>
          ) : null}
          <form onSubmit={async (e) => {
            e.preventDefault();
            if (!utilisateurActif) { setVue('auth'); return; }
            setAvis((prev) => [{ id: 'rev_' + Date.now(), type: cibleAvis, cibleId: cibleAvis === 'produit' ? produit.id : boutique?.id, auteurNom: utilisateurActif.nom, note: Number(note), commentaire, date: new Date().toLocaleDateString('fr-FR') }, ...prev]);
            setCommentaire('');
            notifierToast('Avis publié.');
          }} className="space-y-2.5 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => setCibleAvis('produit')} className={`px-3 py-1 rounded-full text-xs font-bold border ${cibleAvis === 'produit' ? 'bg-[#fff1f0] text-[#ef233c] border-[#ef233c]' : 'border-gray-200 text-gray-600'}`}>Produit</button>
              <button type="button" onClick={() => setCibleAvis('vendeur')} className={`px-3 py-1 rounded-full text-xs font-bold border ${cibleAvis === 'vendeur' ? 'bg-[#fff1f0] text-[#ef233c] border-[#ef233c]' : 'border-gray-200 text-gray-600'}`}>Vendeur</button>
              <select value={note} onChange={(e) => setNote(e.target.value)} className="px-3 py-1 rounded-full border border-gray-200 text-xs font-bold bg-white">
                <option value="5">5/5 ★</option><option value="4">4/5 ★</option><option value="3">3/5 ★</option><option value="2">2/5 ★</option><option value="1">1/5 ★</option>
              </select>
            </div>
            <textarea required rows={2} placeholder="Votre avis sur ce produit ou vendeur..." value={commentaire} onChange={(e) => setCommentaire(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs sm:text-sm outline-none focus:border-[#ef233c]" />
            <button type="submit" className="px-4 py-2 rounded-full bg-[#ef233c] text-white text-xs font-bold">Publier l'avis</button>
          </form>
          {avisLies.length > 0 && (
            <div className="space-y-2 pt-2">
              {avisLies.map((a) => (
                <div key={a.id} className="p-2.5 rounded-xl bg-[#f8f8fa] text-xs">
                  <div className="flex items-center justify-between">
                    <strong className="text-gray-900">{a.auteurNom} <span className="font-normal text-gray-400">({a.type})</span></strong>
                    <span className="text-[#ef233c] font-bold">{'★'.repeat(a.note)}</span>
                  </div>
                  <p className="mt-1 text-gray-700">{a.commentaire}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* PIÈCES SIMILAIRES */}
        {piecesSimilaires.length > 0 && (
          <div className="bg-white rounded-2xl p-3.5 sm:p-5 border border-gray-100 space-y-3">
            <h3 className="text-sm font-extrabold text-gray-900">Pièces similaires</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {piecesSimilaires.map((p) => {
                const px = p.promo > 0 ? Math.round(p.prix * (1 - p.promo / 100)) : p.prix;
                return (
                  <div
                    key={p.id}
                    onClick={() => { setProduitSelectionneId(p.id); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                    className="rounded-xl border border-gray-100 bg-[#f8f8fa] overflow-hidden cursor-pointer hover:border-[#ef233c]/40 transition"
                  >
                    <div className="aspect-square bg-white flex items-center justify-center overflow-hidden">
                      {p.image ? <img src={p.image} alt="" className="w-full h-full object-cover" /> : <Package className="w-8 h-8 text-gray-300" />}
                    </div>
                    <div className="p-2.5 space-y-1">
                      <p className="text-xs font-bold text-gray-900 truncate">{p.nom}</p>
                      <p className="text-xs font-extrabold text-[#ef233c]">{_formatMGA(px)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  const VueVitrineBoutique = () => {
    const boutique = boutiques.find((b) => b.id === boutiqueSelectionneeId);
    if (!boutique) return null;
    const produitsBoutique = produits.filter((p) => p.boutiqueId === boutique.id);
    const avisBoutique = avis.filter((a) => a.cibleId === boutique.id);
    const localisation = [boutique.quartier, boutique.ville].filter(Boolean).join(", ");
    const parsedDate = boutique.creeLe ? new Date(boutique.creeLe) : null;
    const dateCreation =
      parsedDate && !Number.isNaN(parsedDate.getTime())
        ? parsedDate.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })
        : null;

    return (
      <div className="max-w-5xl mx-auto px-3 sm:px-4 py-4 sm:py-6 space-y-5">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {/* BANNIÈRE DE COUVERTURE */}
          <div className="relative z-0 h-36 sm:h-48 w-full bg-gradient-to-r from-[#ef233c] via-[#e02e24] to-[#ff6b35] overflow-hidden">
            {boutique.banniere && (
              <img src={boutique.banniere} alt={boutique.nom} className="w-full h-full object-cover" />
            )}
          </div>

          {/* CONTENU PROFIL + AVATAR CIRCULAIRE CHEVAUCHANT AU PREMIER PLAN */}
          <div className="relative z-10 px-4 sm:px-6 pb-5">
            <div className="-mt-12 sm:-mt-14 mb-3 flex items-end">
              <div className="relative z-20 w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-white bg-[#fff1f0] shadow-md overflow-hidden flex items-center justify-center shrink-0">
                {boutique.logo ? (
                  <img src={boutique.logo} alt={boutique.nom} className="w-full h-full object-cover object-center" />
                ) : (
                  <Store className="w-10 h-10 text-[#ef233c]" />
                )}
              </div>
            </div>

            <div className="space-y-2.5">
              <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900">{boutique.nom}</h1>

              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-gray-200 bg-white text-xs font-semibold text-gray-800">
                  <Truck className="w-3.5 h-3.5 text-[#ef233c]" />
                  Livraison vendeur
                </span>
              </div>

              <div className="space-y-1.5 text-xs sm:text-sm text-gray-600 pt-1">
                {localisation && (
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-gray-400 shrink-0" />
                    <span>{localisation}</span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-gray-400 shrink-0" />
                  <span>{avisBoutique.length > 0 ? `${avisBoutique.length} avis client(s)` : "Pas encore d'avis"}</span>
                </div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
                  <span className="inline-flex items-center gap-1.5">
                    <Truck className="w-4 h-4 text-gray-400 shrink-0" />
                    <span>Livraison : {boutique.delaiLivraison || "1 à 2 jours"}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Package className="w-4 h-4 text-gray-400 shrink-0" />
                    <span>{produitsBoutique.length} article(s)</span>
                  </span>
                </div>
              </div>

              {boutique.description && (
                <p className="text-xs sm:text-sm text-gray-700 leading-relaxed pt-1.5">
                  {boutique.description}
                </p>
              )}

              {dateCreation && (
                <p className="text-[11px] text-gray-400 pt-1">
                  Sur {BRAND} depuis {dateCreation}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {produitsBoutique.map((p) => <CarteProduit key={p.id} produit={p} />)}
        </div>
      </div>
    );
  };

  const produitsPromo = produits.filter((p) => p.promo > 0);
  const meilleuresVentes = [...produits].sort((a, b) => (b.ventes || 0) - (a.ventes || 0)).slice(0, 5);
  const nouveauxProduits = [...produits].sort((a, b) => b.creeLe - a.creeLe).slice(0, 5);

  
  const [ongletAdmin, setOngletAdmin] = useState("apercu");

  const VueEspaceAdmin = () => {

  useEffect(() => {
    if (!supabase || ongletAdmin !== "demandes_vendeur") return;
    let active = true;
    supabase.from("vendor_requests").select("id, raw").then(({ data, error }) => {
      if (!active || error || !Array.isArray(data) || data.length === 0) return;
      const remote = data.map((r) => ({ ...(r.raw || {}), id: r.raw?.id ?? r.id }));
      setDemandesVendeur((prev) => {
        const map = new Map();
        for (const item of (prev || [])) if (item?.id) map.set(String(item.id), item);
        for (const item of remote) if (item?.id) map.set(String(item.id), { ...(map.get(String(item.id)) || {}), ...item });
        return Array.from(map.values());
      });
    });
    return () => { active = false; };
  }, [supabase, ongletAdmin]);



  useEffect(() => {
    if (!supabase || !utilisateurActif || utilisateurActif.role !== "admin") return;
    let initProds = true;
    let connusProds = new Set();
    let initStatuts = true;
    let statutsConnus = new Map();

    const verifierProduitsEtStatutsVendeur = async () => {
      const { data: prodData, error: prodErr } = await supabase.from("products").select("id, raw");
      if (!prodErr && Array.isArray(prodData)) {
        const ids = prodData.map((r) => String(r.id));
        if (initProds) {
          connusProds = new Set(ids);
          initProds = false;
        } else {
          const nouveaux = prodData.filter((r) => !connusProds.has(String(r.id)));
          ids.forEach((id) => connusProds.add(id));
          if (nouveaux.length > 0) {
            const p = nouveaux[0]?.raw || {};
            const nomProd = p.nom || p.titre || "Nouveau produit";
            const ok = await envoyerNotificationApp(
              "Sera401.mg — Nouveau produit",
              nouveaux.length > 1
                ? nouvelles.length + " nouveaux produits publiés."
                : "Produit '" + nomProd + "' ajouté sur la plateforme."
            );
            if (!ok) notifierToast("Nouveau produit : " + nomProd);
          }
        }
      }

      const { data: reqData, error: reqErr } = await supabase.from("vendor_requests").select("id, raw");
      if (!reqErr && Array.isArray(reqData)) {
        if (initStatuts) {
          reqData.forEach((r) => {
            const st = String(r?.raw?.statut || "");
            statutsConnus.set(String(r.id), st);
          });
          initStatuts = false;
        } else {
          const changes = [];
          reqData.forEach((r) => {
            const id = String(r.id);
            const st = String(r?.raw?.statut || "");
            const prevSt = statutsConnus.get(id);
            if (prevSt !== undefined && prevSt !== st) {
              changes.push({ nom: r?.raw?.nomComplet || r?.raw?.nomBoutique || id, statut: st });
            }
            statutsConnus.set(id, st);
          });
          if (changes.length > 0) {
            const ch = changes[0];
            const ok = await envoyerNotificationApp(
              "Sera401.mg — Statut demande vendeur",
              changes.length > 1
                ? changes.length + " demandes vendeur mises à jour."
                : "Dossier de " + ch.nom + " : " + ch.statut + "."
            );
            if (!ok) notifierToast("Demande vendeur (" + ch.nom + ") : " + ch.statut);
          }
        }
      }
    };

    verifierProduitsEtStatutsVendeur();
    const timer = setInterval(verifierProduitsEtStatutsVendeur, 15000);
    return () => clearInterval(timer);
  }, [supabase, utilisateurActif]);

  useEffect(() => {
    if (!supabase || !utilisateurActif || utilisateurActif.role !== "admin") return;
    let initOrders = true;
    let connusOrders = new Set();
    let initUsers = true;
    let connusUsers = new Set();

    const verifierNouvellesCommandesEtComptes = async () => {
      const { data: ordData, error: ordErr } = await supabase.from("orders").select("id, raw");
      if (!ordErr && Array.isArray(ordData)) {
        const ids = ordData.map((r) => String(r.id));
        if (initOrders) {
          connusOrders = new Set(ids);
          initOrders = false;
        } else {
          const nouvelles = ordData.filter((r) => !connusOrders.has(String(r.id)));
          ids.forEach((id) => connusOrders.add(id));
          if (nouvelles.length > 0) {
            const c = nouvelles[0]?.raw || {};
            const ref = c.numero || c.id || "commande";
            const total = c.total ? " (" + c.total + " MGA)" : "";
            const ok = await envoyerNotificationApp(
              "Sera401.mg — Nouvelle commande",
              nouvelles.length > 1
                ? nouvelles.length + " nouvelles commandes reçues."
                : "Commande #" + ref + " reçue" + total + "."
            );
            if (!ok) notifierToast("Nouvelle commande #" + ref + total);
          }
        }
      }

      const { data: usrData, error: usrErr } = await supabase.from("users").select("id, raw");
      if (!usrErr && Array.isArray(usrData)) {
        const ids = usrData.map((r) => String(r.id));
        if (initUsers) {
          connusUsers = new Set(ids);
          initUsers = false;
        } else {
          const nouveaux = usrData.filter((r) => !connusUsers.has(String(r.id)));
          ids.forEach((id) => connusUsers.add(id));
          if (nouveaux.length > 0) {
            const u = nouveaux[0]?.raw || {};
            const nom = u.nom || u.email || "Nouvel utilisateur";
            const role = u.role || "client";
            const ok = await envoyerNotificationApp(
              "Sera401.mg — Nouveau compte",
              nouveaux.length > 1
                ? nouvelles.length + " nouveaux comptes créés."
                : nom + " (" + role + ") vient de s'inscrire."
            );
            if (!ok) notifierToast("Nouveau compte : " + nom + " (" + role + ")");
          }
        }
      }
    };

    verifierNouvellesCommandesEtComptes();
    const timer = setInterval(verifierNouvellesCommandesEtComptes, 15000);
    return () => clearInterval(timer);
  }, [supabase, utilisateurActif]);

  useEffect(() => {
    if (!supabase || !utilisateurActif || utilisateurActif.role !== "admin") return;
    let initial = true;
    let connus = new Set();
    const verifierNouvellesDemandes = async () => {
      const { data, error } = await supabase.from("vendor_requests").select("id, raw");
      if (error || !Array.isArray(data)) return;
      const idsActuels = data.map((r) => String(r.id));
      if (initial) {
        connus = new Set(idsActuels);
        initial = false;
        return;
      }
      const nouvelles = data.filter((r) => !connus.has(String(r.id)));
      idsActuels.forEach((id) => connus.add(id));
      if (nouvelles.length > 0) {
        const premiere = nouvelles[0]?.raw || {};
        const nom = premiere.nomComplet || premiere.nomBoutique || "Nouveau vendeur";
        const ok = await envoyerNotificationApp(
          "Sera401.mg — Nouvelle demande vendeur",
          nouvelles.length > 1
            ? nouvelles.length + " nouvelles demandes vendeur reçues."
            : "Dossier de " + nom + " en attente de validation."
        );
        if (!ok) notifierToast("Nouvelle demande vendeur : " + nom);
      }
    };
    verifierNouvellesDemandes();
    const timer = setInterval(verifierNouvellesDemandes, 15000);
    return () => clearInterval(timer);
  }, [supabase, utilisateurActif]);

    if (!utilisateurActif || utilisateurActif.role !== "admin") {
      return (
        <div className="max-w-xl mx-auto my-12 bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 border border-gray-100 text-center space-y-4 shadow-sm">
          <h2 className="text-xl font-extrabold text-gray-900">Accès réservé à l'administrateur</h2>
          <p className="text-sm text-gray-500">Connectez-vous avec le compte administrateur pour gérer {BRAND}.</p>
          <button
            onClick={() => setVue("auth")}
            className="px-6 py-2.5 rounded-xl bg-[#ef233c] text-white text-sm font-bold"
          >
            Se connecter
          </button>
        </div>
      );
    }

    const totalVolumeCommandes = commandes.reduce((acc, c) => {
      const montant = Number(c.total || c.montantTotal || 0);
      return acc + (Number.isFinite(montant) ? montant : 0);
    }, 0);

    const changerStatutCommandeAdmin = (commande, nouveauStatut) => {
      setCommandes((prev) =>
        prev.map((c) => (c.id === commande.id ? { ...c, statut: nouveauStatut } : c))
      );
      if (commande.clientId) {
        ajouterNotification(
          commande.clientId,
          `Commande #${String(commande.id).slice(-6)} : ${nouveauStatut}`,
          `Mise à jour effectuée par l'administration de ${BRAND}.`
        );
      }
      notifierToast(`Commande #${String(commande.id).slice(-6)} -> ${nouveauStatut}`);
    };

    const changerRoleUtilisateur = (userId, nouveauRole) => {
      setUtilisateurs((prev) =>
        prev.map((u) => {
          if (u.id !== userId) return u;
          if (u.email && u.email.toLowerCase() === "loic90880@gmail.com") {
            return { ...u, role: "admin" };
          }
          return { ...u, role: nouveauRole };
        })
      );
      if (utilisateurActif.id === userId) {
        setUtilisateurActif((prev) => ({ ...prev, role: nouveauRole }));
      }
      notifierToast("Rôle utilisateur mis à jour.");
    };

    const supprimerUtilisateur = (user) => {
      if (user.email && user.email.toLowerCase() === "loic90880@gmail.com") {
        notifierToast("Le compte administrateur principal ne peut pas être supprimé.", "erreur");
        return;
      }
      setUtilisateurs((prev) => prev.filter((u) => u.id !== user.id));
      notifierToast("Utilisateur supprimé.");
    };

    const basculerStatutBoutique = (boutique) => {
      const etatActuel = boutique.statut || "active";
      const prochainEtat = etatActuel === "active" ? "suspendue" : "active";
      setBoutiques((prev) =>
        prev.map((b) => (b.id === boutique.id ? { ...b, statut: prochainEtat } : b))
      );
      notifierToast(`Boutique "${boutique.nom}" : ${prochainEtat}.`);
    };

    const supprimerBoutique = (boutiqueId) => {
      const prodsBoutique = produits.filter((p) => p.boutiqueId === boutiqueId);
      prodsBoutique.forEach((p) => { if (p.image) supprimerImageSupabase(p.image); });
      setBoutiques((prev) => prev.filter((b) => b.id !== boutiqueId));
      setProduits((prev) => prev.filter((p) => p.boutiqueId !== boutiqueId));
      notifierToast("Boutique, produits et images supprimés.");
    };

    const supprimerProduit = (produitId) => {
      const cible = produits.find((p) => p.id === produitId);
      if (cible?.image) supprimerImageSupabase(cible.image);
      setProduits((prev) => prev.filter((p) => p.id !== produitId));
      notifierToast("Produit et image supprimés.");
    };

    const supprimerImageProduitAdmin = async (produit) => {
      if (!produit?.image) {
        notifierToast("Aucune image associée à ce produit.", "erreur");
        return;
      }
      await supprimerImageSupabase(produit.image);
      setProduits((prev) => prev.map((p) => (p.id === produit.id ? { ...p, image: "" } : p)));
      notifierToast("Image supprimée du bucket.");
    };

    const statutsCommande = ["En attente", "Confirmée", "Payée", "Livrée", "Annulée"];

    return (
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-gray-100 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-[var(--brand-soft)] text-[#ef233c] text-xs font-extrabold mb-2">
              Administration • {BRAND}
            </span>
            <h1 className="text-lg sm:text-2xl font-extrabold text-gray-900">Tableau de bord Administrateur</h1>
              <button
                type="button"
                onClick={async () => {
                  if (typeof window === "undefined" || !("Notification" in window)) {
                    notifierToast("Notifications non supportées sur ce navigateur.", "erreur");
                    return;
                  }
                  const perm = await Notification.requestPermission();
                  if (perm === "granted") {
                    await envoyerNotificationApp("Sera401.mg", "Notifications activées avec succès.");
                    notifierToast("Notifications activées.");
                  } else {
                    notifierToast("Permission notifications : " + perm + " (vérifiez les paramètres du navigateur).", "erreur");
                  }
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-gray-900 text-white"
              >
                Activer notifications
              </button>
              <button
                type="button"
                onClick={async () => {
                  const perm = typeof Notification !== "undefined" ? Notification.permission : "indisponible";
                  const ok = await envoyerNotificationApp("Sera401.mg — Test", "Permission actuelle : " + perm);
                  notifierToast(ok ? "Notification test envoyée (" + perm + ")" : "Toast repli (" + (derniereErreurNotif || perm) + ")");
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-bold border border-gray-300 text-gray-800 bg-white"
              >
                Tester notif
              </button>
              <button
                type="button"
                onClick={async () => {
                  const titre = "Sera401.mg — Nouvelle commande";
                  const corps = "Commande #TEST-101 reçue (4Livraison gratuite).";
                  const ok = await envoyerNotificationApp(titre, corps);
                  notifierToast((ok ? "Notif : " : "Toast : ") + corps);
                }}
                className="px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-gray-200 text-gray-700 bg-gray-50"
              >
                Test commande
              </button>
              <button
                type="button"
                onClick={async () => {
                  const titre = "Sera401.mg — Nouveau compte";
                  const corps = "Client Test (client) vient de s'inscrire.";
                  const ok = await envoyerNotificationApp(titre, corps);
                  notifierToast((ok ? "Notif : " : "Toast : ") + corps);
                }}
                className="px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-gray-200 text-gray-700 bg-gray-50"
              >
                Test compte
              </button>
              <button
                type="button"
                onClick={async () => {
                  const titre = "Sera401.mg — Nouvelle demande vendeur";
                  const corps = "Dossier de Boutique Test en attente de validation.";
                  const ok = await envoyerNotificationApp(titre, corps);
                  notifierToast((ok ? "Notif : " : "Toast : ") + corps);
                }}
                className="px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-gray-200 text-gray-700 bg-gray-50"
              >
                Test vendeur
              </button>
              <button
                type="button"
                onClick={async () => {
                  const titre = "Sera401.mg — Nouveau produit";
                  const corps = "Produit 'Article Test' ajouté sur la plateforme.";
                  const ok = await envoyerNotificationApp(titre, corps);
                  notifierToast((ok ? "Notif : " : "Toast : ") + corps);
                }}
                className="px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-gray-200 text-gray-700 bg-gray-50"
              >
                Test produit
              </button>
            <p className="text-xs text-gray-500 mt-1">
              Connecté en tant que {utilisateurActif.nom} ({utilisateurActif.email})
            </p>
          </div>
          <div className="relative z-10 flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0 lg:flex-wrap mt-4 pt-4 border-t border-[var(--border-light)]">
            {[
              { id: "apercu", label: "Aperçu" },
              { id: "commandes", label: `Commandes (${commandes.length})` },
              { id: "boutiques", label: `Boutiques (${boutiques.length})` },
              { id: "demandes_vendeur", label: `Demandes vendeur (${demandesVendeur.length})` },
              { id: "produits", label: `Produits (${produits.length})` },
              { id: "utilisateurs", label: `Utilisateurs (${utilisateurs.length})` },
            ].map((tab) => (
              <button
                type="button"
                onClick={() => { console.log("Clic onglet admin:", tab.id); setOngletAdmin(tab.id); }}
                className={`relative z-10 cursor-pointer select-none px-4 py-2 rounded-xl text-xs font-bold transition ${
                  ongletAdmin === tab.id
                    ? "bg-[#ef233c] text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white rounded-2xl p-4 border border-gray-100">
            <p className="text-xs text-gray-500">Utilisateurs</p>
            <p className="text-lg sm:text-2xl font-extrabold text-gray-900 mt-1">{utilisateurs.length}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-gray-100">
            <p className="text-xs text-gray-500">Boutiques</p>
            <p className="text-lg sm:text-2xl font-extrabold text-gray-900 mt-1">{boutiques.length}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-gray-100">
            <p className="text-xs text-gray-500">Produits</p>
            <p className="text-lg sm:text-2xl font-extrabold text-gray-900 mt-1">{produits.length}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-gray-100">
            <p className="text-xs text-gray-500">Commandes</p>
            <p className="text-lg sm:text-2xl font-extrabold text-gray-900 mt-1">{commandes.length}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-gray-100 col-span-2 lg:col-span-1">
            <p className="text-xs text-gray-500">Volume commandes</p>
            <p className="text-xl font-extrabold text-[#ef233c] mt-1">
              {totalVolumeCommandes.toLocaleString("fr-FR")} Ar
            </p>
          </div>
        </div>

        {ongletAdmin === "apercu" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-gray-100 space-y-3">
              <h2 className="text-base font-extrabold text-gray-900">Dernières commandes</h2>
              {commandes.length === 0 ? (
                <p className="text-sm text-gray-400">Aucune commande enregistrée.</p>
              ) : (
                commandes.slice(0, 5).map((c) => (
                  <div key={c.id} className="flex items-center justify-between py-2 border-b last:border-b-0 text-xs">
                    <div>
                      <p className="font-bold text-gray-800">#{String(c.id).slice(-6)} • {c.clientNom || "Client"}</p>
                      <p className="text-gray-500">{c.modePaiement || "Mobile Money"} • {Number(c.total || 0).toLocaleString("fr-FR")} Ar</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-[var(--brand-soft)] text-[#ef233c] font-bold">
                      {c.statut || "En attente"}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-gray-100 space-y-3">
              <h2 className="text-base font-extrabold text-gray-900">Dernières boutiques</h2>
              {boutiques.length === 0 ? (
                <p className="text-sm text-gray-400">Aucune boutique créée.</p>
              ) : (
                boutiques.slice(0, 5).map((b) => (
                  <div key={b.id} className="flex items-center justify-between py-2 border-b last:border-b-0 text-xs">
                    <div>
                      <p className="font-bold text-gray-800">{safeTxt(b?.nom)}</p>
                      <p className="text-gray-500">{b.ville || "Madagascar"} • {b.telephonePaiement || "Non renseigné"}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-gray-100 text-gray-700 font-bold">
                      {b.statut || "active"}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {ongletAdmin === "commandes" && (
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-gray-100 space-y-4">
            <h2 className="text-base font-extrabold text-gray-900">Gestion des commandes</h2>
            {commandes.length === 0 ? (
              <p className="text-sm text-gray-400">Aucune commande pour le moment.</p>
            ) : (
              <div className="space-y-3">
                {commandes.map((c) => (
                  <div key={c.id} className="p-4 rounded-2xl border border-gray-100 flex flex-wrap items-center justify-between gap-4 text-xs">
                    <div>
                      <p className="font-extrabold text-gray-900">Commande #{String(c.id).slice(-6)}</p>
                      <p className="text-gray-500">
                        Client : {c.clientNom || "Inconnu"} ({c.clientTelephone || "—"}) • Total :{" "}
                        <strong className="text-gray-800">{Number(c.total || 0).toLocaleString("fr-FR")} Ar</strong>
                      </p>
                      {c.referencePaiement && (
                        <p className="text-[#ef233c] font-semibold mt-0.5">Réf. paiement : {c.referencePaiement}</p>
                      )}
                    </div>
                    <select
                      value={c.statut || "En attente"}
                      onChange={(e) => changerStatutCommandeAdmin(c, e.target.value)}
                      className="px-3 py-2 rounded-xl border border-gray-200 bg-gray-50 font-bold text-gray-800"
                    >
                      {statutsCommande.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {ongletAdmin === "boutiques" && (
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-gray-100 space-y-4">
            <h2 className="text-base font-extrabold text-gray-900">Gestion des boutiques</h2>
            {boutiques.length === 0 ? (
              <p className="text-sm text-gray-400">Aucune boutique enregistrée.</p>
            ) : (
              <div className="space-y-3">
                {boutiques.map((b) => (
                  <div key={b.id} className="p-4 rounded-2xl border border-gray-100 flex flex-wrap items-center justify-between gap-4 text-xs">
                    <div>
                      <p className="font-extrabold text-gray-900">{safeTxt(b?.nom)}</p>
                      <p className="text-gray-500">
                        {b.ville || "Madagascar"} • Paiement : {b.telephonePaiement || "Non défini"} • Statut :{" "}
                        <span className="font-bold text-[#ef233c]">{b.statut || "active"}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 pr-0.5">
                      <button
                        onClick={() => basculerStatutBoutique(b)}
                        className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 font-bold"
                      >
                        {(b.statut || "active") === "active" ? "Suspendre" : "Activer"}
                      </button>
                      <button
                        onClick={() => supprimerBoutique(b.id)}
                        className="px-3 py-1.5 rounded-xl bg-red-50 text-red-700 font-bold"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {ongletAdmin === "produits" && (
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-gray-100 space-y-4">
            <h2 className="text-base font-extrabold text-gray-900">Modération des produits</h2>
            {produits.length === 0 ? (
              <p className="text-sm text-gray-400">Aucun produit publié.</p>
            ) : (
              <div className="space-y-3">
                {produits.map((p) => (
                  <div key={p.id} className="p-4 rounded-2xl border border-gray-100 flex flex-wrap items-center justify-between gap-4 text-xs">
                    <div>
                      <p className="font-extrabold text-gray-900">{p.nom}</p>
                      <p className="text-gray-500">
                        {p.categorie || "Divers"} • {Number(p.prix || 0).toLocaleString("fr-FR")} Ar • Stock : {p.stock ?? "—"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {p.image && (
                        <button
                          type="button"
                          onClick={() => supprimerImageProduitAdmin(p)}
                          className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-700 font-bold"
                        >
                          Supprimer image
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => supprimerProduit(p.id)}
                        className="px-3 py-1.5 rounded-xl bg-red-50 text-red-700 font-bold"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {ongletAdmin === "demandes_vendeur" && (() => {
          const dossierActif = demandesVendeur.find((d) => d.id === dossierSelectionneId) || null;
          const validerDemandeVendeur = (dem) => {
            setUtilisateurs((prev) =>
              prev.map((u) =>
                u.id === dem.userId || (dem.email && u.email?.toLowerCase() === dem.email.toLowerCase())
                  ? { ...u, role: "vendeur", telephone: dem.telephone || u.telephone, ville: dem.ville || u.ville, quartier: dem.adresse || u.quartier }
                  : u
              )
            );
            setBoutiques((prev) => {
              const existe = prev.some((b) => b.proprietaireId === dem.userId || b.nom?.toLowerCase() === dem.nomBoutique?.toLowerCase());
              if (existe) return prev;
              return [
                {
                  id: "btq_" + Date.now(),
                  proprietaireId: dem.userId,
                  nom: dem.nomBoutique,
                  categorie: dem.categorieBoutique,
                  ville: dem.ville,
                  telephonePaiement: dem.telephoneMobileMoney,
                  description: dem.description,
                  logo: dem.cinRecto || "",
                  active: true,
                  creeLe: Date.now()
                },
                ...prev
              ];
            });
            setDemandesVendeur((prev) => prev.map((d) => (d.id === dem.id ? { ...d, statut: "validee" } : d)));
            notifierToast(`Demande de ${dem.nomComplet} validée : rôle vendeur activé.`);
          };


          const crc32Table = (() => {
            const t = new Uint32Array(256);
            for (let n = 0; n < 256; n++) {
              let c = n;
              for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
              t[n] = c >>> 0;
            }
            return t;
          })();
          const calcCrc32 = (bytes) => {
            let crc = 0xffffffff;
            for (let i = 0; i < bytes.length; i++) crc = crc32Table[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
            return (crc ^ 0xffffffff) >>> 0;
          };
          const construireZipStore = (fichiers) => {
            const enc = new TextEncoder();
            const localParts = [];
            const centralParts = [];
            let offset = 0;
            for (const f of fichiers) {
              const nameBytes = enc.encode(f.nom);
              const dataBytes = f.data instanceof Uint8Array ? f.data : new Uint8Array(f.data);
              const crc = calcCrc32(dataBytes);
              const size = dataBytes.length;

              const localHdr = new Uint8Array(30 + nameBytes.length);
              const lv = new DataView(localHdr.buffer);
              lv.setUint32(0, 0x04034b50, true);
              lv.setUint16(4, 20, true);
              lv.setUint16(6, 0x0800, true);
              lv.setUint16(8, 0, true);
              lv.setUint16(10, 0, true);
              lv.setUint16(12, 0, true);
              lv.setUint32(14, crc, true);
              lv.setUint32(18, size, true);
              lv.setUint32(22, size, true);
              lv.setUint16(26, nameBytes.length, true);
              lv.setUint16(28, 0, true);
              localHdr.set(nameBytes, 30);

              localParts.push(localHdr, dataBytes);

              const cenHdr = new Uint8Array(46 + nameBytes.length);
              const cv = new DataView(cenHdr.buffer);
              cv.setUint32(0, 0x02014b50, true);
              cv.setUint16(4, 20, true);
              cv.setUint16(6, 20, true);
              cv.setUint16(8, 0x0800, true);
              cv.setUint16(10, 0, true);
              cv.setUint16(12, 0, true);
              cv.setUint16(14, 0, true);
              cv.setUint32(16, crc, true);
              cv.setUint32(20, size, true);
              cv.setUint32(24, size, true);
              cv.setUint16(28, nameBytes.length, true);
              cv.setUint16(30, 0, true);
              cv.setUint16(32, 0, true);
              cv.setUint16(34, 0, true);
              cv.setUint16(36, 0, true);
              cv.setUint32(38, 0, true);
              cv.setUint32(42, offset, true);
              cenHdr.set(nameBytes, 46);

              centralParts.push(cenHdr);
              offset += localHdr.length + size;
            }
            const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
            const eocd = new Uint8Array(22);
            const ev = new DataView(eocd.buffer);
            ev.setUint32(0, 0x06054b50, true);
            ev.setUint16(4, 0, true);
            ev.setUint16(6, 0, true);
            ev.setUint16(8, fichiers.length, true);
            ev.setUint16(10, fichiers.length, true);
            ev.setUint32(12, centralSize, true);
            ev.setUint32(16, offset, true);
            ev.setUint16(20, 0, true);
            return new Blob([...localParts, ...centralParts, eocd], { type: "application/zip" });
          };
          const lireImageEnOctets = async (src) => {
            if (!src) return null;
            try {
              const res = await fetch(src);
              if (!res.ok) return null;
              const buf = await res.arrayBuffer();
              return new Uint8Array(buf);
            } catch {
              return null;
            }
          };
          const exporterDossierZip = async (dem) => {
            const vendeurPropre = String(dem.nomComplet || dem.nomBoutique || dem.id || "vendeur").trim().replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/^_+|_+$/g, "") || "vendeur";
            const baseNom = vendeurPropre + "_sera401.mg";
            const texte = [
              "DOSSIER DEMANDE VENDEUR",
              "=======================",
              "ID : " + (dem.id || ""),
              "Statut : " + (dem.statut || ""),
              "Date : " + (dem.creeLe || ""),
              "Nom complet : " + (dem.nomComplet || ""),
              "Email : " + (dem.email || ""),
              "Telephone : " + (dem.telephone || ""),
              "CIN : " + (dem.numeroCin || "") + " (delivre le " + (dem.dateCin || "") + " a " + (dem.lieuCin || "") + ")",
              "Ville : " + (dem.ville || ""),
              "Adresse : " + (dem.adresse || ""),
              "Boutique : " + (dem.nomBoutique || "") + " (" + (dem.categorieBoutique || "") + ")",
              "Mobile Money : " + (dem.telephoneMobileMoney || ""),
              "Description : " + (dem.description || "")
            ].join("\n");
            const fichiers = [{ nom: baseNom + ".txt", data: new TextEncoder().encode(texte) }];
            const rectoBytes = await lireImageEnOctets(dem.cinRecto);
            if (rectoBytes) fichiers.push({ nom: "cin_recto.jpg", data: rectoBytes });
            const versoBytes = await lireImageEnOctets(dem.cinVerso);
            if (versoBytes) fichiers.push({ nom: "cin_verso.jpg", data: versoBytes });
            const blob = construireZipStore(fichiers);
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = baseNom + ".zip";
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 2000);
            notifierToast("Archive ZIP exportée (" + fichiers.length + " fichier(s)).");
          };

          const refuserDemandeVendeur = async (dem) => {
            if (dem.cinRecto) await supprimerImageSupabase(dem.cinRecto);
            if (dem.cinVerso) await supprimerImageSupabase(dem.cinVerso);
            setDemandesVendeur((prev) => prev.map((d) => (d.id === dem.id ? { ...d, statut: "refusee", cinRecto: "", cinVerso: "" } : d)));
            notifierToast(`Demande de ${dem.nomComplet} refusée et photos CIN supprimées.`);
          };

          return (
            <div className="bg-white rounded-3xl p-4 sm:p-6 border border-gray-100 space-y-5 text-xs">
              <h2 className="text-base font-extrabold text-gray-900">Dossiers de demande vendeur</h2>
              {demandesVendeur.length === 0 ? (
                <p className="text-gray-500">Aucune demande vendeur pour le moment.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {demandesVendeur.map((d) => {
                    const estSelectionne = dossierActif?.id === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setDossierSelectionneId(d.id)}
                        className={`p-4 rounded-2xl border text-left flex flex-col items-center gap-2 transition ${estSelectionne ? "border-[#ef233c] bg-[#fff5f6]" : "border-gray-200 hover:bg-gray-50"}`}
                      >
                        <Folder className="w-10 h-10 text-amber-500" />
                        <span className="font-extrabold text-gray-900 text-center line-clamp-1">{d.nomComplet}</span>
                        <span className="text-[11px] text-gray-500 text-center line-clamp-1">{d.nomBoutique}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${d.statut === "validee" ? "bg-emerald-100 text-emerald-700" : d.statut === "refusee" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"}`}>
                          {d.statut}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {dossierActif && (
                <div className="p-5 rounded-2xl border border-gray-200 bg-gray-50 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-gray-900">Dossier : {dossierActif.nomComplet}</h3>
                    <span className="text-gray-500">{dossierActif.creeLe}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <p><span className="font-bold">Email :</span> {dossierActif.email}</p>
                    <p><span className="font-bold">Téléphone :</span> {dossierActif.telephone}</p>
                    <p><span className="font-bold">CIN :</span> {dossierActif.numeroCin} (délivré le {dossierActif.dateCin} à {dossierActif.lieuCin})</p>
                    <p><span className="font-bold">Ville & Adresse :</span> {dossierActif.ville} — {dossierActif.adresse}</p>
                    <p><span className="font-bold">Boutique :</span> {dossierActif.nomBoutique} ({dossierActif.categorieBoutique})</p>
                    <p><span className="font-bold">Mobile Money :</span> {dossierActif.telephoneMobileMoney}</p>
                  </div>
                  <p><span className="font-bold">Description :</span> {dossierActif.description}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <p className="font-bold mb-1">CIN Recto</p>
                      {dossierActif.cinRecto ? <img src={dossierActif.cinRecto} alt="CIN Recto" className="h-36 w-full object-cover rounded-xl border bg-white" /> : <p className="text-gray-400">Aucune image</p>}
                    </div>
                    <div>
                      <p className="font-bold mb-1">CIN Verso</p>
                      {dossierActif.cinVerso ? <img src={dossierActif.cinVerso} alt="CIN Verso" className="h-36 w-full object-cover rounded-xl border bg-white" /> : <p className="text-gray-400">Aucune image</p>}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => validerDemandeVendeur(dossierActif)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold"
                    >
                      Valider vendeur
                    </button>
                    <button
                      type="button"
                      onClick={() => refuserDemandeVendeur(dossierActif)}
                      className="px-4 py-2 rounded-xl bg-red-600 text-white font-bold"
                    >
                      Refuser
                    </button>
                    <button
                      type="button"
                      onClick={() => exporterDossierZip(dossierActif)}
                      className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold"
                    >
                      Exporter ZIP (.txt + .jpg)
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {ongletAdmin === "utilisateurs" && (
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-gray-100 space-y-4">
            <h2 className="text-base font-extrabold text-gray-900">Gestion des utilisateurs</h2>
            {utilisateurs.length === 0 ? (
              <p className="text-sm text-gray-400">Aucun utilisateur.</p>
            ) : (
              <div className="space-y-3">
                {utilisateurs.map((u) => {
                  const estAdminPrincipal = u.email && u.email.toLowerCase() === "loic90880@gmail.com";
                  return (
                    <div key={u.id} className="p-4 rounded-2xl border border-gray-100 flex flex-wrap items-center justify-between gap-4 text-xs">
                      <div>
                        <p className="font-extrabold text-gray-900">{u.nom || "Utilisateur"}</p>
                        <p className="text-gray-500">
                          {u.email} • {u.ville || "Madagascar"} • Inscrit le {u.creeLe || "—"}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 pr-0.5">
                        <select
                          disabled={estAdminPrincipal}
                          value={u.role || "client"}
                          onChange={(e) => changerRoleUtilisateur(u.id, e.target.value)}
                          className="px-3 py-1.5 rounded-xl border border-gray-200 bg-gray-50 font-bold text-gray-800 disabled:opacity-60"
                        >
                          <option value="client">client</option>
                          <option value="vendeur">vendeur</option>
                          <option value="admin">admin</option>
                        </select>
                        {!estAdminPrincipal && (
                          <button
                            onClick={() => supprimerUtilisateur(u)}
                            className="px-3 py-1.5 rounded-xl bg-red-50 text-red-700 font-bold"
                          >
                            Supprimer
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--bg-page)] text-[var(--text-main)] flex flex-col transition-colors">
      {toast && (
        <div className={`fixed bottom-24 left-1/2 -translate-x-1/2 md:left-auto md:translate-x-0 md:bottom-6 md:right-4 z-50 max-w-[calc(100vw-2rem)] w-max px-4 py-3 rounded-2xl shadow-2xl text-white text-xs font-bold flex items-center gap-2 ${toast.type === 'erreur' ? 'bg-red-600' : 'bg-[#ef233c]'}`}>
          <CheckCircle className="w-4 h-4" /> {typeof toast?.message === "object" && toast?.message !== null ? JSON.stringify(toast.message) : toast?.message}
        </div>
      )}

      <header className="bg-[var(--bg-surface)] border-b border-[var(--border-light)] sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-2.5 sm:px-4 py-2.5 flex items-center justify-between gap-1.5 sm:gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
            <LogoMarque onClick={() => { setCategorieFiltre('Toutes'); setVue('accueil'); }} />

            <button
              onClick={() => setVue(vue === 'catalogue' ? 'accueil' : 'catalogue')}
              aria-label="Catalogue et catégories"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center text-[var(--text-main)] hover:bg-[var(--bg-card)] transition-colors shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              onClick={() => setRechercheOuverte((v) => !v)}
              aria-label="Rechercher"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[var(--bg-card)] border border-[var(--border-light)] flex items-center justify-center text-[var(--text-main)] hover:border-[#ef233c]/50 shrink-0"
            >
              <Search className="w-4 h-4" />
            </button>


          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 pr-0.5">
            <div className="inline-flex items-center gap-1.5 shrink-0"><button
              onClick={() => setThemeClair((v) => !v)}
              aria-label="Changer le thème"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center text-[var(--text-main)] hover:bg-[var(--bg-card)] shrink-0"
            >
              {themeClair ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button><div className="relative inline-flex items-center">
    <button
      type="button"
      onClick={() => {
    setMenuCompteOuvert(false);
    setVue("notifications");
  }}
      aria-label="Notifications"
      className="relative p-2 rounded-full border border-[var(--border-light)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:border-[#ef233c] transition flex items-center justify-center shrink-0"
    >
      <Bell className="w-4 h-4" />
      {Array.isArray(notifications) && notifications.filter((n) => !n.lu).length > 0 && (
        <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#ef233c] text-white text-[10px] font-extrabold flex items-center justify-center">
          {notifications.filter((n) => !n.lu).length}
        </span>
      )}
    </button>
    {menuCompteOuvert === "notif" && (
      <div className="fixed sm:absolute right-3 sm:right-0 top-14 sm:top-full mt-2 w-72 max-w-[90vw] rounded-2xl bg-[var(--bg-card)] border border-[var(--border-light)] shadow-xl z-50 p-3 space-y-2">
        <div className="flex items-center justify-between pb-2 border-b border-[var(--border-light)]">
          <span className="text-xs font-extrabold">Notifications</span>
          {typeof setNotifications === "function" && Array.isArray(notifications) && notifications.length > 0 && (
            <button
              type="button"
              onClick={() => setNotifications((prev) => prev.map((n) => ({ ...n, lu: true })))}
              className="text-[11px] font-bold text-[#ef233c]"
            >
              Tout lire
            </button>
          )}
        </div>
        {(!Array.isArray(notifications) || notifications.length === 0) ? (
          <p className="text-xs text-[var(--text-muted)] py-3 text-center">Aucune notification pour le moment.</p>
        ) : (
          <div className="max-h-60 overflow-y-auto divide-y divide-[var(--border-light)]">
            {notifications.slice(0, 8).map((n, idx) => (
              <div key={n.id || idx} className="py-2 text-xs space-y-0.5">
                <p className="font-semibold leading-snug">{safeTxt(n?.titre ?? n?.message ?? n?.texte, "Notification")}</p>
                {n?.date && <p className="text-[10px] text-[var(--text-muted)]">{safeTxt(n.date)}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    )}
  </div></div>

            <button
              onClick={() => setVue('panier')}
              aria-label="Panier"
              className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[var(--bg-card)] border border-[var(--border-light)] flex items-center justify-center text-[var(--text-main)] shrink-0"
            >
              <ShoppingCart className="w-4 h-4" />
              {(Array.isArray(panier) ? panier : []).reduce((s, i) => s + (Number(i?.quantite) || 0), 0) > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#ef233c] text-white text-[10px] font-extrabold flex items-center justify-center">
                  {(Array.isArray(panier) ? panier : []).reduce((s, i) => s + (Number(i?.quantite) || 0), 0)}
                </span>
              )}
            </button>

            <div className="h-6 w-[1px] bg-[var(--border-light)] hidden sm:block" />

            <button
              onClick={() => {
                if (!utilisateurActif) {
                  setMenuCompteOuvert(false);
                  setVue('auth');
                } else {
                  setMenuCompteOuvert((prev) => !prev);
                }
              }}
              aria-label="Compte utilisateur"
              className="h-8 sm:h-9 min-w-[36px] sm:min-w-[40px] px-2.5 rounded-xl border border-[#ef233c]/40 bg-[var(--bg-card)] hover:border-[#ef233c] flex items-center justify-center gap-1.5 text-xs font-bold shrink-0"
            >
              <User className="w-4 h-4" />
              {utilisateurActif && <span className="hidden sm:inline">{utilisateurActif.nom.split(' ')[0]}</span>}
            </button>
          </div>
        </div>

        {(rechercheOuverte || vue === 'catalogue') && (
          <div className="max-w-7xl mx-auto px-3 sm:px-4 pb-2.5">
            <div className="flex items-center bg-[var(--bg-card)] border border-[var(--border-light)] focus-within:border-[#ef233c] rounded-full px-3 py-1.5">
              <Search className="w-4 h-4 text-[#ef233c] mr-2 shrink-0" />
              <input
                type="text"
                value={recherche}
                onChange={(e) => { setRecherche(e.target.value); if (vue !== 'catalogue') setVue('catalogue'); }}
                placeholder={`Rechercher un produit sur ${typeof BRAND === "string" ? BRAND : "notre boutique"}...`}
                className="w-full bg-transparent text-xs sm:text-sm text-[var(--text-main)] outline-none"
              />
              <select
                value={villeFiltre}
                onChange={(e) => setVilleFiltre(e.target.value)}
                className="text-[11px] font-bold text-[#ef233c] bg-transparent border-l border-[var(--border-light)] pl-2 ml-2 outline-none max-w-[105px]"
              >
                <option value="Toutes" className="bg-[#1b1b20] text-white">Madagascar</option>
                {VILLES_MADAGASCAR.map((v) => (
                  <option key={typeof v?.nom === "object" && v?.nom !== null ? (v.nom.nom || JSON.stringify(v.nom)) : v?.nom} value={typeof v?.nom === "object" && v?.nom !== null ? (v.nom.nom || JSON.stringify(v.nom)) : v?.nom} className="bg-[#1b1b20] text-white">{typeof v?.nom === "object" && v?.nom !== null ? (v.nom.nom || JSON.stringify(v.nom)) : v?.nom}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        <nav className="border-t border-[var(--border-light)]/60 overflow-x-auto no-scrollbar">
          <div className="max-w-7xl mx-auto px-3 sm:px-4 flex items-center gap-4 whitespace-nowrap text-xs">
            <button
              onClick={() => { setCategorieFiltre('Toutes'); setVue('accueil'); }}
              className={`py-2 border-b-2 transition-colors ${vue === 'accueil' ? 'border-[#ef233c] text-[#ef233c] font-extrabold' : 'border-transparent text-[var(--text-muted)] font-medium'}`}
            >
              Accueil
            </button>
            <button
              onClick={() => { setCategorieFiltre('Toutes'); setVue('catalogue'); }}
              className={`py-2 border-b-2 transition-colors ${categorieFiltre === 'Toutes' && vue === 'catalogue' ? 'border-[#ef233c] text-[#ef233c] font-extrabold' : 'border-transparent text-[var(--text-muted)] font-medium'}`}
            >
              Dernières annonces
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={typeof cat === "object" && cat !== null ? (cat.nom || cat.label || cat.titre || JSON.stringify(cat)) : cat}
                onClick={() => { setCategorieFiltre(cat); setVue('catalogue'); }}
                className={`py-2 border-b-2 transition-colors ${categorieFiltre === cat && vue === 'catalogue' ? 'border-[#ef233c] text-[#ef233c] font-extrabold' : 'border-transparent text-[var(--text-muted)] font-medium'}`}
              >
                {typeof cat === "object" && cat !== null ? (cat.nom || cat.label || cat.titre || JSON.stringify(cat)) : cat}
              </button>
            ))}
          </div>
        </nav>
      </header>

      <main className="flex-1">
        {vue === 'admin' && <VueEspaceAdmin />}
        {vue === 'auth' && <VueAuthentification setUtilisateurActif={setUtilisateurActif} />}
        {vue === 'vendeur' && <VueEspaceVendeur />}
        {vue === 'client' && <VueEspaceClient
      utilisateurActif={utilisateurActif}
      ongletClient={ongletClient}
      setOngletClient={setOngletClient}
      commandes={commandes}
      produits={produits}
      favoris={favoris}
      mesNotifications={mesNotifications}
      demandesVendeur={demandesVendeur}
      setDemandesVendeur={setDemandesVendeur}
      formDemandeVendeur={formDemandeVendeur}
      
     setUtilisateurActif={setUtilisateurActif} />}
        {vue === 'checkout' && <VueCheckout />}
        {vue === 'produit' && <VueDetailProduit />}
        {vue === 'boutique' && <VueVitrineBoutique />}

      
        {vue === 'checkout' && <VueCheckout />}
        {vue === 'produit' && <VueDetailProduit />}
        {vue === 'boutique' && <VueVitrineBoutique />}

                {vue === "notifications" && (() => {
          const DELAI_48H = 48 * 60 * 60 * 1000;
          const maintenant = Date.now();
          const roleStr = String(utilisateurActif?.role || "").toLowerCase().trim();
          const estAdmin = roleStr.includes("admin");
          const estVendeur = !estAdmin && (roleStr.includes("vendeur") || roleStr.includes("seller") || roleStr.includes("boutique"));
          const userId = String(utilisateurActif?.id || utilisateurActif?.uid || utilisateurActif?.email || utilisateurActif?.nom || "invite").toLowerCase().trim();
          const userEmail = String(utilisateurActif?.email || "").toLowerCase().trim();
          const userNom = String(utilisateurActif?.nom || "").toLowerCase().trim();
          const userShopId = String(utilisateurActif?.boutiqueId || utilisateurActif?.shopId || "").toLowerCase().trim();

          const STATUTS_VENDEUR = [
            "En attente de paiement",
            "Paiement confirmé",
            "Commande confirmée",
            "En préparation",
            "Expédiée",
            "En livraison",
            "Livrée",
            "Annulée"
          ];

          let etatCmd = { messagesParCmd: {}, preuvesParCmd: {}, transmisesParCmd: {}, lusParUserCmd: [] };
          try {
            const brut = JSON.parse(localStorage.getItem("sera401mg_flux_cmd_v3") || "{}");
            const msgsPropres = {};
            if (brut.messagesParCmd && typeof brut.messagesParCmd === "object") {
              Object.keys(brut.messagesParCmd).forEach((k) => {
                const liste = Array.isArray(brut.messagesParCmd[k])
                  ? brut.messagesParCmd[k].filter((m) => m && (m.permanent || !m.creeAt || (maintenant - Number(m.creeAt)) < DELAI_48H))
                  : [];
                if (liste.length > 0) msgsPropres[k] = liste;
              });
            }
            etatCmd = {
              messagesParCmd: msgsPropres,
              preuvesParCmd: brut.preuvesParCmd && typeof brut.preuvesParCmd === "object" ? brut.preuvesParCmd : {},
              transmisesParCmd: brut.transmisesParCmd && typeof brut.transmisesParCmd === "object" ? brut.transmisesParCmd : {},
              lusParUserCmd: Array.isArray(brut.lusParUserCmd) ? brut.lusParUserCmd.map(String) : []
            };
            localStorage.setItem("sera401mg_flux_cmd_v3", JSON.stringify(etatCmd));
          } catch {}

          const sauvegarder = (next) => {
            try {
              localStorage.setItem("sera401mg_flux_cmd_v3", JSON.stringify(next));
            } catch {}
          };

          const enregistrerNotifSupabase = async (payload) => {
              if (!supabase) return;
              try {
                const nowIso = new Date().toISOString();
                const expIso = new Date(Date.now() + DELAI_48H).toISOString();
                const { error } = await supabase.from("notifications").upsert([{
                  id: payload.id,
                  commande_id: String(payload.commande_id),
                  user_id: payload.user_id || userId,
                  role_cible: payload.role_cible || "admin",
                  type_event: payload.type_event || "message",
                  titre: payload.titre || "",
                  message: payload.message || "",
                  statut_commande: payload.statut_commande || null,
                  lu: Boolean(payload.lu),
                  permanent: Boolean(payload.permanent),
                  cree_at: nowIso,
                  expire_at: expIso
                }], { onConflict: "id" });
                if (error) console.error("ERR_NOTIF_UPSERT:", error);
              } catch (e) {
                console.error("ERR_NOTIF_UPSERT_CATCH:", e);
              }
            };
            const uploadPreuveBucket = async (fichierObj, cmdId, dataUrlSecours) => {
              if (!supabase) throw new Error("Client Supabase non initialisé.");
              let sourceBlob = fichierObj || null;
              if (!sourceBlob && dataUrlSecours) {
                const res = await fetch(dataUrlSecours);
                sourceBlob = await res.blob();
              }
              if (!sourceBlob) return { url: null, chemin: null };
              const ext = (sourceBlob.type && sourceBlob.type.split("/")[1]) ? sourceBlob.type.split("/")[1].replace("jpeg", "jpg") : "jpg";
              const cleanCmd = String(cmdId || "cmd").replace(/[^a-zA-Z0-9_-]/g, "_");
              const filePath = `preuves/${cleanCmd}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.${ext}`;
              const contentType = sourceBlob.type || "image/jpeg";
              const { error } = await supabase.storage
                .from("media")
                .upload(filePath, sourceBlob, { contentType, upsert: true });
              if (error) {
                console.error("ERR_UPLOAD_PREUVE:", error);
                throw new Error(error.message || "Échec téléchargement preuve");
              }
              const { data } = supabase.storage.from("media").getPublicUrl(filePath);
              return { url: data.publicUrl, chemin: `media/${filePath}` };
            };
            const envoyerMessageOuPreuve = async (e) => {
            e.preventDefault();
            if (envoiEnCours) return;
            if (!cmdOuverte) return;
            const idStr = String(cmdOuverte.id);
            const formEl = e.currentTarget;
            const texte = String(formEl.elements?.texteMsg?.value || "").trim();
            const dataUrlSecours = String(formEl.dataset?.preuveUrl || "");
            const preuveNom = String(formEl.dataset?.preuveNom || "Preuve de paiement");
            const fichierObj = window.__seraPreuveFile || formEl.elements?.fichierPreuve?.files?.[0] || null;

            if (!texte && !dataUrlSecours && !fichierObj) {
              setToast({ message: "Ajoutez une preuve de paiement ou un message.", type: "erreur" });
              return;
            }
            setEnvoiEnCours(true);
            try {

            let preuveUrlFinale = null;
            let cheminStorage = null;
            if (fichierObj || dataUrlSecours) {
              const resUp = await uploadPreuveBucket(fichierObj, idStr, dataUrlSecours);
              preuveUrlFinale = resUp.url;
              cheminStorage = resUp.chemin;
            }

            const msgId = "msg_" + Date.now();
            const msg = {
              id: msgId,
              type: preuveUrlFinale ? "preuve_client_admin" : "message_libre",
              permanent: Boolean(preuveUrlFinale),
              auteur: utilisateurActif?.nom || (estAdmin ? "Administrateur" : estVendeur ? "Vendeur" : "Client"),
              roleLabel: preuveUrlFinale ? "Client → Administrateur (Preuve)" : (estAdmin ? "Administrateur" : estVendeur ? "Vendeur" : "Client"),
              photo: trouverPhoto(utilisateurActif),
              texte,
              preuveUrl: preuveUrlFinale,
              preuveNom: preuveUrlFinale ? preuveNom : null,
              cheminStorage,
              creeAt: Date.now(),
              heure: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
            };

            const nextPreuves = { ...etatCmd.preuvesParCmd };
            if (preuveUrlFinale) {
              nextPreuves[idStr] = { url: preuveUrlFinale, nom: preuveNom, cheminStorage, envoyeAt: Date.now() };
            }

            const msgsActuels = (etatCmd.messagesParCmd[idStr] || []).filter((m) => m.permanent || (Date.now() - Number(m.creeAt)) < DELAI_48H);
            sauvegarder({
              ...etatCmd,
              preuvesParCmd: nextPreuves,
              messagesParCmd: { ...etatCmd.messagesParCmd, [idStr]: [...msgsActuels, msg] }
            });

            await enregistrerNotifSupabase({
              id: msgId,
              commande_id: idStr,
              user_id: userId,
              role_cible: "admin",
              type_event: preuveUrlFinale ? "preuve_paiement" : "message",
              titre: preuveUrlFinale ? `Preuve paiement #${idStr}` : `Message #${idStr}`,
              message: preuveUrlFinale ? (texte || `Preuve envoyée (${preuveNom})`) : texte,
              statut_commande: cmdOuverte.statut || cmdOuverte.status || "En cours",
              permanent: Boolean(preuveUrlFinale)
            });

            window.__seraPreuveFile = null;
            if (formEl.elements?.texteMsg) formEl.elements.texteMsg.value = "";
            if (formEl.elements?.fichierPreuve) formEl.elements.fichierPreuve.value = "";
            if (formEl.dataset) {
              delete formEl.dataset.preuveUrl;
              delete formEl.dataset.preuveNom;
            }
            setApercuPreuveLocal("");
              setToast({ message: preuveUrlFinale ? "Preuve enregistrée et transmise à l'administrateur." : "Message envoyé (48h).", type: "succes" });
            } catch (errEnvoi) {
              console.error("ERR_ENVOI_MSG_PREUVE:", errEnvoi);
              setToast({ message: errEnvoi?.message || "Erreur lors de l'envoi.", type: "erreur" });
            } finally {
              setEnvoiEnCours(false);
            }
          };

          const transmettreAuVendeur = async (cmd) => {
            if (!cmd) return;
            const idStr = String(cmd.id);
            const msgsActuels = etatCmd.messagesParCmd[idStr] || [];
            const preuveCmd = etatCmd.preuvesParCmd[idStr] || msgsActuels.find((m) => m.preuveUrl) || null;
            if (!preuveCmd?.url) {
              setToast({ message: "La preuve de paiement du client est requise avant transmission.", type: "erreur" });
              return;
            }
            const transId = "trans_" + Date.now();
            const ficheTransmission = {
              id: transId,
              type: "transmission_vendeur",
              permanent: true,
              auteur: utilisateurActif?.nom || "Administrateur",
              roleLabel: "Administrateur → Vendeur",
              photo: trouverPhoto(utilisateurActif),
              produits: formaterProduits(cmd),
              montant: montantRecupere(cmd),
              adresse: formaterAdresse(cmd),
              client: formaterClient(cmd),
              creeAt: Date.now(),
              heure: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
            };
            sauvegarder({
              ...etatCmd,
              preuvesParCmd: { ...etatCmd.preuvesParCmd, [idStr]: { url: preuveCmd.url, nom: preuveCmd.nom || "Preuve", envoyeAt: Date.now() } },
              transmisesParCmd: { ...etatCmd.transmisesParCmd, [idStr]: true },
              messagesParCmd: { ...etatCmd.messagesParCmd, [idStr]: [...msgsActuels, ficheTransmission] }
            });

            await enregistrerNotifSupabase({
              id: transId,
              commande_id: idStr,
              user_id: userId,
              role_cible: "vendeur",
              type_event: "transmission_vendeur",
              titre: `Commande #${idStr} transmise`,
              message: `Produits: ${ficheTransmission.produits} | Récupéré: ${ficheTransmission.montant} | Adresse: ${ficheTransmission.adresse} | Client: ${ficheTransmission.client}`,
              statut_commande: cmd.statut || cmd.status || "En cours",
              permanent: true
            });

            setToast({ message: `Détails commande #${idStr} et client transmis au vendeur (sans preuve de paiement).`, type: "succes" });
          };

          const cliquerStatutVendeur = async (cmd, nouveauStatut) => {
            if (!cmd) return;
            const idStr = String(cmd.id);
            const estStatutLivre = String(nouveauStatut).toLowerCase() === "livrée" || String(nouveauStatut).toLowerCase() === "livré";

            if (typeof setCommandes === "function") {
              setCommandes((prev) =>
                Array.isArray(prev)
                  ? prev.map((item) => (String(item.id) === idStr ? { ...item, statut: nouveauStatut, status: nouveauStatut } : item))
                  : prev
              );
            }

            const relaisId = "relais_" + Date.now();
            const msgRelais = {
              id: relaisId,
              auteur: utilisateurActif?.nom || "Vendeur",
              roleLabel: "Vendeur → Admin → Client",
              photo: trouverPhoto(utilisateurActif),
              texte: `Statut "${nouveauStatut}" transmis au client par l'intermédiaire de l'administrateur.`,
              creeAt: Date.now(),
              heure: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
            };

            const nextMsgs = { ...etatCmd.messagesParCmd };
            const nextTransmises = { ...etatCmd.transmisesParCmd };
            const nextPreuves = { ...etatCmd.preuvesParCmd };

            if (estStatutLivre) {
              delete nextMsgs[idStr];
              delete nextTransmises[idStr];
              delete nextPreuves[idStr];
            } else {
              nextMsgs[idStr] = [...(nextMsgs[idStr] || []), msgRelais];
            }

            sauvegarder({
              ...etatCmd,
              messagesParCmd: nextMsgs,
              transmisesParCmd: nextTransmises,
              preuvesParCmd: nextPreuves
            });

            await enregistrerNotifSupabase({
              id: relaisId,
              commande_id: idStr,
              user_id: userId,
              role_cible: "client",
              type_event: "relais_statut",
              titre: `Statut #${idStr}: ${nouveauStatut}`,
              message: msgRelais.texte,
              statut_commande: nouveauStatut,
              permanent: false
            });

            if (estStatutLivre) setDossierSelectionneId(null);
            setToast({ message: `Statut "${nouveauStatut}" transmis au client via l'admin.`, type: "succes" });
          };

          const estLivree = (cmd) => { const st = String(cmd?.statut || cmd?.status || "").toLowerCase().trim(); return st === "livrée" || st === "livree" || st === "livré" || st === "livre"; };
            const appartientAuClientConnecte = (cmd) => { const cmdUserId = String(cmd?.clientId || cmd?.acheteurId || cmd?.userId || cmd?.utilisateurId || "").toLowerCase().trim(); const cmdEmail = String(cmd?.email || cmd?.clientEmail || cmd?.acheteurEmail || "").toLowerCase().trim(); const cmdNom = String(cmd?.clientNom || cmd?.nomClient || cmd?.acheteurNom || cmd?.client || "").toLowerCase().trim(); if (typeof utilisateurActif !== "undefined" && utilisateurActif?.id && cmdUserId && cmdUserId === String(utilisateurActif.id).toLowerCase().trim()) return true; if (typeof userEmail !== "undefined" && userEmail && cmdEmail && cmdEmail === String(userEmail).toLowerCase().trim()) return true; if (typeof userNom !== "undefined" && userNom && cmdNom && cmdNom === String(userNom).toLowerCase().trim()) return true; return false; };
            const appartientAuVendeurConnecte = (cmd) => { const idStr = String(cmd.id); if (!etatCmd.transmisesParCmd[idStr]) return false; const cmdShopId = String(cmd?.boutiqueId || cmd?.shopId || cmd?.vendeurId || cmd?.sellerId || "").toLowerCase().trim(); const cmdVendeurNom = String(cmd?.vendeurNom || cmd?.nomVendeur || cmd?.boutiqueNom || "").toLowerCase().trim(); if (typeof userShopId !== "undefined" && userShopId && cmdShopId) return cmdShopId === String(userShopId).toLowerCase().trim(); if (typeof utilisateurActif !== "undefined" && utilisateurActif?.id && cmdShopId) return cmdShopId === String(utilisateurActif.id).toLowerCase().trim(); if (typeof userNom !== "undefined" && userNom && cmdVendeurNom) return cmdVendeurNom === String(userNom).toLowerCase().trim(); return true; };
            const listeCommandesBase = Array.isArray(commandes) ? commandes.filter((cmd) => cmd && cmd.id != null && !estLivree(cmd)) : [];
            const commandesVisibles = estAdmin ? listeCommandesBase : estVendeur ? listeCommandesBase.filter(appartientAuVendeurConnecte) : listeCommandesBase.filter(appartientAuClientConnecte);
            const cleLecture = (cmdId) => String(cmdId ?? "");
            const trouverPhoto = (obj) => String(obj?.photo || obj?.avatar || obj?.clientPhoto || obj?.photoUrl || obj?.image || "").trim();
            const initiales = (nom) => { const parts = String(nom || "").trim().split(/s+/).filter(Boolean); if (!parts.length) return "U"; return (parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0]).toUpperCase(); };
            const montantRecupere = (cmd) => { const val = cmd?.montantRecupere ?? cmd?.montant_recupere ?? cmd?.total ?? cmd?.montant ?? cmd?.prixTotal ?? 0; if (typeof val === "number") return val.toLocaleString("fr-FR") + " Ar"; return String(val || "0 Ar"); };
            const formaterProduits = (cmd) => { if (Array.isArray(cmd?.produits) && cmd.produits.length) return cmd.produits.map((p) => (typeof p === "string" ? p : String(p?.nom || p?.titre || p?.name || "Produit") + (p?.quantite || p?.qte ? " x" + (p.quantite || p.qte) : ""))).join(", "); return String(cmd?.produitsTexte || cmd?.produits || cmd?.article || cmd?.nomProduit || "—"); };
            const formaterAdresse = (cmd) => String(cmd?.adresseLivraison || cmd?.adresse || cmd?.quartier || cmd?.ville || "—");
            const formaterClient = (cmd) => { const nom = cmd?.clientNom || cmd?.nomClient || cmd?.acheteurNom || cmd?.client || ""; const tel = cmd?.clientTel || cmd?.telephone || cmd?.tel || cmd?.phone || ""; return [nom, tel].filter(Boolean).join(" • ") || "—"; };
            const ouvrirCommande = async (cmd) => { if (!cmd || cmd.id == null) return; const idStr = String(cmd.id); setDossierSelectionneId(cmd.id); const cle = cleLecture(cmd.id); if (typeof sauvegarder === "function" && etatCmd && Array.isArray(etatCmd.lusParUserCmd) && !etatCmd.lusParUserCmd.includes(cle)) { sauvegarder({ ...etatCmd, lusParUserCmd: [...etatCmd.lusParUserCmd, cle] }); } if (typeof chargerNotifsSupabase === "function") { await chargerNotifsSupabase(idStr); } };
            const textePropre = (val, fallback = "") => { if (val == null) return fallback; if (typeof val === "string") return val.trim(); if (typeof val === "number" || typeof val === "boolean") return String(val); return fallback; };
            const handlePreuveChange = (e) => {
              const file = e?.target?.files?.[0];
              if (!file) return;
              window.__seraPreuveFile = file;
              if (typeof setPreuveFichier === "function") setPreuveFichier(file);
              const reader = new FileReader();
              reader.onload = () => {
                const urlData = String(reader.result || "");
                setApercuPreuveLocal(urlData);
                if (e?.target?.form?.dataset) {
                  e.target.form.dataset.preuveUrl = urlData;
                  e.target.form.dataset.preuveNom = file.name || "Preuve de paiement";
                }
                if (typeof setPreuveApercu === "function") setPreuveApercu(urlData);
              };
              reader.readAsDataURL(file);
              };
            const cmdOuverte = dossierSelectionneId != null ? (commandesVisibles.find((item) => String(item.id) === String(dossierSelectionneId)) || (Array.isArray(commandes) ? commandes.find((item) => String(item?.id) === String(dossierSelectionneId)) : null) || null) : null;
            const nonLusCount = commandesVisibles.filter((cmd) => !etatCmd.lusParUserCmd.includes(cleLecture(cmd.id))).length;

          return (
            <div
              style={{ backgroundColor: "#f8fafc" }}
              className="fixed inset-0 z-[9999] w-screen h-screen text-[#0f172a] flex flex-col overflow-hidden"
            >
              <div style={{ backgroundColor: "#ffffff" }} className="px-3 sm:px-5 py-3 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (cmdOuverte) setDossierSelectionneId(null);
                      else setVue("accueil");
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold hover:border-[#ef233c] transition shrink-0"
                  >
                    &lt; {cmdOuverte ? "Commandes" : "Retour"}
                  </button>
                  <div className="min-w-0">
                    <h1 className="text-base sm:text-lg font-extrabold flex items-center gap-2 truncate">
                      <span className="truncate">{cmdOuverte ? `Commande #${cmdOuverte.id}` : "Mes Commandes"}</span>
                      {!cmdOuverte && nonLusCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#ef233c] text-white text-[11px] font-extrabold shrink-0">
                          {nonLusCount}
                        </span>
                      )}
                    </h1>
                    <p className="text-[11px] text-slate-500 truncate">
                      {cmdOuverte
                        ? "Discussion privée"
                        : "Vos notifications et discussions uniquement • Retirée une fois livrée"}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-bold shrink-0">
                  {estAdmin ? "Admin" : estVendeur ? "Vendeur" : "Client"}
                </span>
              </div>

              {!cmdOuverte ? (
                <div className="flex-1 overflow-y-auto px-3 sm:px-5 py-4">
                  <div className="max-w-4xl mx-auto w-full space-y-2.5 pb-6">
                    {commandesVisibles.length === 0 ? (
                      <div style={{ backgroundColor: "#ffffff" }} className="rounded-3xl p-10 text-center border border-slate-200 text-slate-500 text-sm">
                        {estVendeur
                          ? "Aucune commande ne vous a encore été transmise par l'administrateur."
                          : estAdmin
                            ? "Aucune commande active pour le moment."
                            : "Vous n'avez aucune commande active pour le moment."}
                      </div>
                    ) : (
                      commandesVisibles.map((cmd) => {
                        const idStr = String(cmd.id);
                        const photoCli = trouverPhoto(cmd);
                        const nomCli = cmd?.clientNom || cmd?.nomClient || cmd?.acheteurNom || "Client";
                        const nonLu = !etatCmd.lusParUserCmd.includes(cleLecture(cmd.id));
                        const estTransmise = Boolean(etatCmd.transmisesParCmd[idStr]);
                        return (
                          <div
                            key={cmd.id}
                            onClick={() => ouvrirCommande(cmd)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                ouvrirCommande(cmd);
                              }
                            }}
                            style={{ backgroundColor: "#ffffff" }}
                            className="p-3.5 rounded-2xl border border-slate-200 hover:border-[#ef233c] transition cursor-pointer flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="relative w-12 h-12 rounded-full shrink-0 bg-[#ef233c]/15 border border-slate-200 flex items-center justify-center overflow-hidden font-extrabold text-sm text-[#ef233c]">
                                {photoCli ? <img src={photoCli} alt={nomCli} className="w-full h-full object-cover" /> : initiales(nomCli)}
                                <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white" />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className={"text-sm truncate " + (nonLu ? "font-extrabold" : "font-semibold")}>
                                    Commande #{cmd.id}
                                  </p>
                                  <span className="px-2 py-0.5 rounded-full bg-[#ef233c]/15 text-[#ef233c] text-[10px] font-bold shrink-0">
                                    {cmd.statut || cmd.status || "En cours"}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-500 truncate mt-0.5">
                                  {nomCli} • {montantRecupere(cmd)}
                                  {estAdmin ? (estTransmise ? " • Transmise au vendeur" : " • En attente transmission") : ""}
                                </p>
                              </div>
                            </div>
                            {nonLu && (
                              <span className="w-5 h-5 rounded-full bg-[#ef233c] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0">
                                1
                              </span>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              ) : (() => {
                try {
                  const idStr = String(cmdOuverte.id);
                const msgsLocales = etatCmd.messagesParCmd[idStr] || [];
                  const notifsLiees = (Array.isArray(notifsDb) ? notifsDb : [])
                    .filter((n) => String(n?.commande_id || "") === idStr)
                    .map((n) => ({
                      id: n.id,
                      type: n.type_event || "notification_db",
                      permanent: Boolean(n.permanent),
                      auteur: n.role_cible === "vendeur" ? "Vendeur" : (n.role_cible === "client" ? "Client" : "Notification"),
                      roleLabel: n.titre || n.type_event || "Supabase",
                      texte: n.message || n.titre || "",
                      creeAt: n.cree_at ? Date.parse(n.cree_at) : Date.now(),
                      heure: n.cree_at ? new Date(n.cree_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : ""
                    }));
                  const msgsCmd = [...msgsLocales, ...notifsLiees]
    .filter((item, idx, arr) => arr.findIndex((x) => String(x.id) === String(item.id)) === idx)
    .filter((m) => {
      const txt = String(m?.texte || m?.message || "").trim();
      const lbl = String(m?.roleLabel || m?.titre || "").trim();
      if (/^Preuve paiement #/i.test(lbl) || /^Preuve paiement #/i.test(txt)) return false;
      if (/^Buckets+(preuves-paiement|media)s*:/i.test(txt)) return false;
      return true;
    });
                const preuveDansMsg = msgsCmd.find((m) => m.preuveUrl)?.preuveUrl || "";
                const preuveUrl = etatCmd.preuvesParCmd[idStr]?.url || preuveDansMsg || "";
                const estTransmise = Boolean(etatCmd.transmisesParCmd[idStr]);
                const photoCli = trouverPhoto(cmdOuverte);
                const nomCli = cmdOuverte?.clientNom || cmdOuverte?.nomClient || cmdOuverte?.acheteurNom || "Client";

                return (
                  <div className="flex-1 min-h-0 h-[100dvh] max-h-[100dvh] flex flex-col overflow-hidden max-w-4xl w-full mx-auto">
                    <div style={{ backgroundColor: "#ffffff" }} className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-full shrink-0 bg-[#ef233c]/15 flex items-center justify-center overflow-hidden font-extrabold text-xs text-[#ef233c]">
                          {photoCli ? <img src={photoCli} alt={nomCli} className="w-full h-full object-cover" /> : initiales(nomCli)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold truncate">Commande #{cmdOuverte.id}</p>
                          <p className="text-[11px] text-slate-500 truncate">{cmdOuverte.statut || cmdOuverte.status || "En cours"}</p>
                        </div>
                      </div>
                      <span className="text-xs font-extrabold text-emerald-600 shrink-0">{montantRecupere(cmdOuverte)}</span>
                    </div>

                    <div className="flex-1 min-h-0 overflow-y-auto p-4 pb-32 space-y-3">
                      <div style={{ backgroundColor: "#ffffff" }} className="p-3.5 rounded-2xl border border-slate-200 text-xs space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] font-bold text-[#ef233c]">
                          <span>DÉTAILS COMMANDE &amp; CLIENT</span>
                          <span>#{cmdOuverte.id}</span>
                        </div>
                        <p><span className="text-slate-500">Produits :</span> <span className="font-semibold">{formaterProduits(cmdOuverte)}</span></p>
                        <p><span className="text-slate-500">Argent récupéré :</span> <span className="font-extrabold text-emerald-600">{montantRecupere(cmdOuverte)}</span></p>
                        <p><span className="text-slate-500">Adresse de livraison :</span> <span className="font-semibold">{formaterAdresse(cmdOuverte)}</span></p>
                        <p><span className="text-slate-500">Détails du client :</span> <span className="font-semibold">{formaterClient(cmdOuverte)}</span></p>
                      </div>

                      {!estVendeur && preuveUrl && (
                        <div style={{ backgroundColor: "#ffffff" }} className="p-3 rounded-2xl border border-slate-200 space-y-2">
                          <p className="text-[11px] font-bold text-slate-500">Preuve de paiement (Client → Administrateur) :</p>
                          <img
                            src={preuveUrl}
                            alt="Preuve de paiement"
                            className="max-h-44 rounded-xl border border-slate-200 object-contain"
                          />
                        </div>
                      )}

                      {preuveUrl && estAdmin && (
                        <div className="p-3 rounded-2xl bg-[#ef233c]/10 border border-[#ef233c]/30 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#ef233c]">
                            {estTransmise ? "Déjà transmise au vendeur" : "Preuve reçue : transmettre uniquement commande et client"}
                          </span>
                          <button
                            type="button"
                            onClick={() => transmettreAuVendeur(cmdOuverte)}
                            className="px-3.5 py-2 rounded-xl bg-[#ef233c] hover:bg-[#d90429] text-white text-xs font-extrabold transition"
                          >
                            Transmettre la commande au vendeur
                          </button>
                        </div>
                      )}

                      {estVendeur && estTransmise && (
                        <div style={{ backgroundColor: "#ffffff" }} className="p-3 rounded-2xl border border-slate-200 space-y-2">
                          <p className="text-[11px] font-bold text-slate-500">
                            Statut vendeur (chaque clic est transmis au client via l&apos;administrateur) :
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {STATUTS_VENDEUR.map((stLabel) => {
                              const estActuel = String(cmdOuverte.statut || cmdOuverte.status || "").toLowerCase() === stLabel.toLowerCase();
                              return (
                                <button
                                  key={stLabel}
                                  type="button"
                                  onClick={() => cliquerStatutVendeur(cmdOuverte, stLabel)}
                                  className={"px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition " + (estActuel ? "bg-[#ef233c] text-white border-[#ef233c]" : "bg-slate-100 text-slate-900 border-slate-200 hover:border-[#ef233c]")}
                                >
                                  {stLabel}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {msgsCmd
                        .filter((m) => !(estVendeur && m.type === "preuve_client_admin"))
                        .map((m) => (
                          <div key={m.id} className="flex items-start gap-2.5 text-xs">
                            <div className="w-8 h-8 rounded-full shrink-0 bg-[#ef233c]/15 flex items-center justify-center overflow-hidden font-bold text-[11px] text-[#ef233c]">
                              {m.photo ? <img src={m.photo} alt={m.auteur} className="w-full h-full object-cover" /> : initiales(m.auteur)}
                            </div>
                            <div style={{ backgroundColor: "#ffffff" }} className="flex-1 rounded-2xl p-3 border border-slate-200 space-y-1.5">
                              <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-slate-500">
                                <span>{m.roleLabel} • {m.auteur}</span>
                                <span>{m.heure}</span>
                              </div>
                              {m.type === "transmission_vendeur" ? (
                                <div className="space-y-1 text-[11px]">
                                  <p className="font-extrabold text-[#ef233c]">Commande et client transmis au vendeur :</p>
                                  <p><span className="text-slate-500">Produits :</span> {textePropre(m.produits)}</p>
                                  <p><span className="text-slate-500">Argent récupéré :</span> {textePropre(m.montant)}</p>
                                  <p><span className="text-slate-500">Adresse livraison :</span> {textePropre(m.adresse)}</p>
                                  <p><span className="text-slate-500">Détails client :</span> {textePropre(m.client)}</p>
                                </div>
                              ) : (
                                textePropre(m.texte) && <p className="leading-relaxed break-words">{textePropre(m.texte)}</p>
                              )}
                              {!estVendeur && m.preuveUrl && (
                                <img
                                  src={m.preuveUrl}
                                  alt={m.preuveNom || "Preuve de paiement"}
                                  className="max-h-36 rounded-xl border border-slate-200 object-contain"
                                />
                              )}
                            </div>
                          </div>
                        ))}
                    </div>

                    <form onSubmit={envoyerMessageOuPreuve} style={{ backgroundColor: "#ffffff" }} className="p-3 border-t border-slate-200 space-y-2 shrink-0 fixed bottom-0 left-0 right-0 z-40 max-w-4xl mx-auto">
              {apercuPreuveLocal && (
                <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center gap-2 min-w-0">
                    <img src={apercuPreuveLocal} alt="Aperçu preuve" className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0" />
                    <span className="text-[11px] font-bold text-slate-700 truncate">Aperçu preuve prête à envoyer</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setApercuPreuveLocal("");
                      window.__seraPreuveFile = null;
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-200 text-slate-800 text-[11px] font-bold shrink-0"
                  >
                    Retirer
                  </button>
                </div>
              )}
                      <div className="flex items-center justify-between gap-2">
                        {!estVendeur ? (
                          <label className="px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold cursor-pointer hover:border-[#ef233c] transition">
                            Preuve de paiement (image)
                            <input
                              type="file"
                              name="fichierPreuve"
                              accept="image/*"
                              onChange={handlePreuveChange}
                              className="hidden"
                            />
                          </label>
                        ) : (
                          <span className="text-[10px] font-bold text-slate-500">Détails commande &amp; client uniquement</span>
                        )}
                        <span className="text-[10px] text-slate-500">Messages supprimés après 48h</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          name="texteMsg"
                          placeholder="Écrire un message..."
                          className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
                        />
                      <button type="submit" disabled={envoiEnCours} className={"px-4 py-2 rounded-xl text-white text-xs font-bold shrink-0 transition " + (envoiEnCours ? "bg-slate-400 cursor-not-allowed opacity-70" : "bg-[#ef233c]")}>{envoiEnCours ? "Envoi..." : "Envoyer"}</button>
                      </div>
                    </form>
                    </div>
                );
                } catch (errCmdRender) { console.error("ERR_CMD_OUVERTE:", errCmdRender); return <div style={{backgroundColor:"#fee2e2",color:"#7f1d1d",padding:"12px",fontSize:"12px",zIndex:99999}}><b>Erreur rendu commande :</b> {String(errCmdRender?.message || errCmdRender)}</div>; } })()}
            </div>
        );
      })()}

      {vue === 'panier' && (
          <div className="max-w-4xl mx-auto w-full px-3 sm:px-4 py-5 sm:py-8">
    <div className="flex items-center justify-between gap-3 mb-6">
      <h1 className="text-lg sm:text-2xl font-extrabold">Mon Panier</h1>
              {panier.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setPanier([]);
                    try { localStorage.removeItem("cart"); } catch {}
                  }}
                  className="px-3 py-1.5 rounded-xl border border-[#ef233c]/40 text-[#ef233c] hover:bg-[#ef233c]/10 text-xs font-bold shrink-0 transition"
                >
                  Vider tout le panier
                </button>
              )}
      
    </div>
            {panier.length === 0 ? (
              <div className="bg-[var(--bg-card)] rounded-3xl p-10 text-center border border-[var(--border-light)] text-[var(--text-muted)]">
                Votre panier est vide.
              </div>
            ) : (
              <div className="space-y-4 pb-24">
                  {(() => {
                    const lignesValides = panier
                      .map((item) => {
                        const prod = produits.find((p) => String(p.id) === String(item.produitId));
                        if (!prod) return null;
                        const prixFinal = (prod?.promo ?? 0) > 0 ? Math.round(prod.prix * (1 - prod.promo / 100)) : prod.prix;
                        const estCoche = item.selected !== false;
                        return { item, prod, prixFinal, estCoche };
                      })
                      .filter(Boolean);

                    const groupesMap = new Map();
                    for (const entry of lignesValides) {
                      const shopId = String(entry.prod.boutiqueId || entry.item.boutiqueId || "default");
                      const shopObj = boutiques.find((b) => String(b.id) === shopId);
                      const shopNom = shopObj?.nom || entry.prod.boutiqueNom || "Boutique Sera401";
                      if (!groupesMap.has(shopId)) {
                        groupesMap.set(shopId, { shopId, shopNom, entries: [] });
                      }
                      groupesMap.get(shopId).entries.push(entry);
                    }
                    const groupes = Array.from(groupesMap.values());

                    const coches = lignesValides.filter((e) => e.estCoche);
                    const totalSelection = coches.reduce((acc, e) => acc + e.prixFinal * (Number(e.item.quantite) || 1), 0);
                    const nbArticlesSelection = coches.reduce((acc, e) => acc + (Number(e.item.quantite) || 1), 0);

                    const toggleItem = (produitId) => {
                      setPanier((prev) =>
                        prev.map((i) =>
                          String(i.produitId) === String(produitId)
                            ? { ...i, selected: i.selected === false ? true : false }
                            : i
                        )
                      );
                    };

                    const toggleShop = (entries) => {
                      const ids = new Set(entries.map((e) => String(e.item.produitId)));
                      const tousCoches = entries.every((e) => e.estCoche);
                      setPanier((prev) =>
                        prev.map((i) =>
                          ids.has(String(i.produitId)) ? { ...i, selected: !tousCoches } : i
                        )
                      );
                    };

                    const allerCheckout = () => {
                      if (coches.length > 0) {
                        const idsCoches = new Set(coches.map((e) => String(e.item.produitId)));
                        try {
                          sessionStorage.setItem("sera401_selected_cart_ids", JSON.stringify(Array.from(idsCoches)));
                        } catch {}
                      }
                      setVue("checkout");
                    };

                    return (
                      <>
                        <div className="space-y-3">
                          {groupes.map((grp) => {
                            const tousCochesShop = grp.entries.every((e) => e.estCoche);
                            return (
                              <div
                                key={grp.shopId}
                                className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-light)] overflow-hidden"
                              >
                                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[var(--border-light)] bg-[var(--bg-surface)]/50">
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <button
                                      type="button"
                                      onClick={() => toggleShop(grp.entries)}
                                      aria-label={"Sélectionner " + grp.shopNom}
                                      className={"w-5 h-5 rounded-full border flex items-center justify-center shrink-0 text-[11px] font-bold transition " + (tousCochesShop ? "bg-[#ef233c] border-[#ef233c] text-white" : "border-[var(--text-muted)] text-transparent")}
                                    >
                                      ✓
                                    </button>
                                    <Store className="w-4 h-4 text-[#ef233c] shrink-0" />
                                    <span className="font-bold text-xs sm:text-sm truncate">{grp.shopNom}</span>
                                  </div>
                                  {grp.shopId !== "default" && (
                                    <button
                                      type="button"
                                      onClick={() => {
    const firstProd = grp.entries?.[0]?.prod;
    if (firstProd?.id !== undefined) setProduitSelectionneId(firstProd.id);
    setVue("produit");
  }}
                                      className="text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-main)] shrink-0"
                                    >
                                      Voir &gt;
                                    </button>
                                  )}
                                </div>

                                <div className="divide-y divide-[var(--border-light)]">
                                  {grp.entries.map(({ item, prod, prixFinal, estCoche }) => {
                                    const imgSrc = prod.image || (Array.isArray(prod.images) && prod.images[0]) || "";
                                    return (
                                      <div key={item.produitId} className="p-3.5 flex items-center gap-3">
                                        <button
                                          type="button"
                                          onClick={() => toggleItem(item.produitId)}
                                          aria-label={"Sélectionner " + prod.nom}
                                          className={"w-5 h-5 rounded-full border flex items-center justify-center shrink-0 text-[11px] font-bold transition " + (estCoche ? "bg-[#ef233c] border-[#ef233c] text-white" : "border-[var(--text-muted)] text-transparent")}
                                        >
                                          ✓
                                        </button>

                                        <div onClick={() => { setProduitSelectionneId(prod.id); setVue("produit"); }} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setProduitSelectionneId(prod.id); setVue("produit"); } }} className="w-20 h-20 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-light)] overflow-hidden shrink-0 flex items-center justify-center cursor-pointer">
                                          {imgSrc ? (
                                            <img src={imgSrc} alt={prod.nom} className="w-full h-full object-cover" />
                                          ) : (
                                            <Package className="w-6 h-6 text-[var(--text-muted)]" />
                                          )}
                                        </div>

                                        <div className="flex-1 min-w-0 space-y-1.5">
                                          <div className="flex items-start justify-between gap-2">
                                            <p onClick={() => { setProduitSelectionneId(prod.id); setVue("produit"); }} className="font-bold text-sm leading-snug line-clamp-2 cursor-pointer hover:text-[#ef233c] transition">{prod.nom}</p>
                                            <button
                                              type="button"
                                              onClick={() => setPanier((prev) => prev.filter((i) => i.produitId !== prod.id))}
                                              className="p-1 text-[var(--text-muted)] hover:text-[#ef233c] shrink-0"
                                              title="Supprimer"
                                            >
                                              <Trash2 className="w-4 h-4" />
                                            </button>
                                          </div>

                                          <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-light)] text-[11px] text-[var(--text-muted)] font-semibold">
                                              {prod.categorie || "Article"} • ×{item.quantite}
                                            </span>
                                            <div className="flex items-center gap-1.5 shrink-0">
                                              <button
                                                type="button"
                                                onClick={() => setPanier((prev) => prev.map((i) => i.produitId === prod.id ? { ...i, quantite: Math.max(1, i.quantite - 1) } : i))}
                                                className="w-6 h-6 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-light)] font-bold text-xs"
                                              >
                                                -
                                              </button>
                                              <span className="text-xs font-bold min-w-[16px] text-center">{item.quantite}</span>
                                              <button
                                                type="button"
                                                onClick={() => setPanier((prev) => prev.map((i) => i.produitId === prod.id ? { ...i, quantite: Math.min(prod.stock || 99, i.quantite + 1) } : i))}
                                                className="w-6 h-6 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-light)] font-bold text-xs"
                                              >
                                                +
                                              </button>
                                            </div>
                                          </div>

                                          <div className="flex items-center justify-between gap-2 pt-0.5">
                                            <span className="text-[11px] text-emerald-500 font-semibold">
                                              {(prod?.promo ?? 0) > 0 ? "-" + prod.promo + "% promo" : "Disponible"}
                                            </span>
                                            <span className="text-sm font-extrabold text-[#ef233c]">
                                              {_formatMGA(prixFinal * (Number(item.quantite) || 1))}
                                            </span>
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <div className="fixed bottom-14 left-0 right-0 z-30 bg-[var(--bg-card)]/95 backdrop-blur border-t border-[var(--border-light)] px-3 py-2.5 flex items-center justify-between gap-3">
                          <div className="text-xs font-semibold text-[var(--text-muted)] shrink-0">
                            {nbArticlesSelection} sélectionné{nbArticlesSelection > 1 ? "s" : ""}
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <span className="text-[11px] text-[var(--text-muted)] block leading-none">Total</span>
                              <span className="text-sm font-extrabold text-[#ef233c]">
                                {_formatMGA(coches.length === lignesValides.length ? totalPanier : totalSelection)}
                              </span>
                            </div>
                            <button
                              type="button"
                              disabled={coches.length === 0}
                              onClick={allerCheckout}
                              className="px-4 py-2.5 rounded-xl bg-[#ef233c] hover:bg-[#c8162c] disabled:opacity-40 text-white font-bold text-xs sm:text-sm shrink-0"
                            >
                              Passer la commande
                            </button>
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </div>
            )}
          </div>
        )}

        {vue === 'promotions' && (
          <div className="max-w-7xl mx-auto px-3 sm:px-4 py-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-light)]">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-[#ef233c] text-white text-[10px] font-extrabold uppercase">Flash</span>
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">Promotions</h1>
                <span className="px-2 py-0.5 rounded-full bg-[var(--brand-soft)] text-[#ef233c] text-xs font-extrabold">
                  {produitsPromo.length}
                </span>
              </div>
              <button
                onClick={() => setVue('catalogue')}
                className="text-xs font-bold text-[#ff7b54] hover:text-[#ef233c]"
              >
                Tout le catalogue
              </button>
            </div>
            {produitsPromo.length === 0 ? (
              <div className="bg-[var(--bg-card)] rounded-2xl p-8 border border-[var(--border-light)] text-center space-y-2">
                <p className="text-sm font-extrabold">Aucune promotion active</p>
                <p className="text-xs text-[var(--text-muted)]">Revenez bientôt pour découvrir les offres flash.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {produitsPromo.map((p) => <CarteProduit key={p.id} produit={p} />)}
              </div>
            )}
          </div>
        )}

        {vue === 'catalogue' && (
          <div className="max-w-7xl mx-auto px-3 sm:px-4 py-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-[var(--border-light)]">
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight truncate">
                  {categorieFiltre === 'Toutes' ? 'Dernières annonces' : categorieFiltre}
                </h1>
                <span className="px-2 py-0.5 rounded-full bg-[var(--brand-soft)] text-[#ef233c] text-xs font-extrabold shrink-0">
                  {produitsFiltres.length}
                </span>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 pr-0.5">
                <select
                  value={villeFiltre}
                  onChange={(e) => setVilleFiltre(e.target.value)}
                  className="px-3 py-1.5 rounded-full border border-[var(--border-light)] text-xs font-semibold bg-[var(--bg-card)] text-[var(--text-main)] outline-none"
                >
                  <option value="Toutes">Toutes les villes</option>
                  {VILLES_MADAGASCAR.map((v) => <option key={typeof v?.nom === "object" && v?.nom !== null ? (v.nom.nom || JSON.stringify(v.nom)) : v?.nom} value={typeof v?.nom === "object" && v?.nom !== null ? (v.nom.nom || JSON.stringify(v.nom)) : v?.nom}>{typeof v?.nom === "object" && v?.nom !== null ? (v.nom.nom || JSON.stringify(v.nom)) : v?.nom}</option>)}
                </select>
                <select
                  value={triCatalogue}
                  onChange={(e) => setTriCatalogue(e.target.value)}
                  className="px-3 py-1.5 rounded-full border border-[var(--border-light)] text-xs font-semibold bg-[var(--bg-card)] text-[var(--text-main)] outline-none"
                >
                  <option value="recent">Récents</option>
                  <option value="prix_asc">Prix ↑</option>
                  <option value="prix_desc">Prix ↓</option>
                  <option value="ventes">Populaires</option>
                </select>
              </div>
            </div>

            {produitsFiltres.length === 0 ? (
              <div className="bg-[var(--bg-card)] rounded-2xl p-8 border border-[var(--border-light)] text-center space-y-3">
                <p className="text-sm font-extrabold">Aucun article trouvé</p>
                <p className="text-xs text-[var(--text-muted)]">Essayez une autre recherche, catégorie ou ville à Madagascar.</p>
                <button
                  onClick={() => { setRecherche(''); setCategorieFiltre('Toutes'); setVilleFiltre('Toutes'); }}
                  className="px-4 py-2 rounded-full bg-[#ef233c] text-white text-xs font-bold"
                >
                  Réinitialiser les filtres
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {produitsFiltres.map((p) => <CarteProduit key={p.id} produit={p} />)}
              </div>
            )}
          </div>
        )}

        {vue === 'accueil' && (
          <div className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-6 space-y-8">
            {/* Grille 2 colonnes de tuiles rubriques inspirée des captures, adaptée à sera 401.mg */}
            

            {/* Carte À la une / Paiement & Marketplace */}
            <section className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-light)] p-3.5 sm:p-4 flex items-center justify-between gap-3">
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#ef233c] uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>À la une • {BRAND}</span>
                </div>
                <h2 className="text-base sm:text-lg font-extrabold leading-snug text-[var(--text-main)]">
                  Achetez et vendez partout à Madagascar avec Orange Money, MVola et Airtel Money
                </h2>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => setVue('catalogue')}
                    className="w-7 h-7 rounded-full bg-white text-[#111114] flex items-center justify-center shadow"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-6 h-1.5 rounded-full bg-[#ef233c]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-gray-600" />
                  <span className="w-1.5 h-1.5 rounded-full bg-gray-600" />
                </div>
              </div>

              {(utilisateurActif?.role === "vendeur" || utilisateurActif?.role === "admin") && (
<button
                onClick={() => setVue('vendeur')}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-[#cc1829] hover:bg-[#ef233c] text-white flex flex-col items-center justify-center gap-1 shrink-0 shadow-lg transition-colors"
              >
                <Store className="w-7 h-7" />
                <span className="text-[11px] font-extrabold">Publier</span>
              </button>
              )}
            </section>

            {/* Section Dernières annonces */}
            {produits.length === 0 ? (
              <section className="bg-[var(--bg-card)] rounded-3xl p-6 sm:p-8 border border-[var(--border-light)] text-center space-y-3">
                <h2 className="text-lg font-extrabold">{BRAND} est prêt</h2>
                <p className="text-xs sm:text-sm text-[var(--text-muted)] max-w-md mx-auto">
                  Créez votre boutique dans l'espace vendeur et publiez vos premières annonces pour Madagascar.
                </p>
                {(utilisateurActif?.role === "vendeur" || utilisateurActif?.role === "admin") && (
<button
                  onClick={() => setVue('vendeur')}
                  className="px-5 py-2.5 rounded-full bg-[#ef233c] hover:bg-[#c8162c] text-white font-bold text-xs shadow-sm"
                >
                  Ouvrir ma boutique
                </button>
                )}
              </section>
            ) : (
              <div className="space-y-8">
                <section className="space-y-3">
                  <div className="flex items-end justify-between pb-2.5 border-b border-[var(--border-light)]">
                    <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-none">
                      Dernières annonces
                    </h2>
                    <button
                      onClick={() => setVue('catalogue')}
                      className="text-xs font-bold text-[#ff7b54] hover:text-[#ef233c] shrink-0"
                    >
                      Voir plus
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    {nouveauxProduits.map((p) => <CarteProduit key={p.id} produit={p} />)}
                  </div>
                </section>

                {produitsPromo.length > 0 && (
                  <section className="space-y-3">
                    <div className="flex items-end justify-between pb-2.5 border-b border-[var(--border-light)]">
                      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 pr-0.5">
                        <span className="px-2 py-0.5 rounded bg-[#ef233c] text-white text-[10px] font-extrabold uppercase">Flash</span>
                        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">Promotions</h2>
                      </div>
                      <button onClick={() => setVue('catalogue')} className="text-xs font-bold text-[#ff7b54]">
                        Voir plus
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                      {produitsPromo.slice(0, 6).map((p) => <CarteProduit key={p.id} produit={p} />)}
                    </div>
                  </section>
                )}

                <section className="space-y-3">
                  <div className="flex items-end justify-between pb-2.5 border-b border-[var(--border-light)]">
                    <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">Meilleures ventes</h2>
                    <button onClick={() => setVue('catalogue')} className="text-xs font-bold text-[#ff7b54]">
                      Voir plus
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    {meilleuresVentes.map((p) => <CarteProduit key={p.id} produit={p} />)}
                  </div>
                </section>
              </div>
            )}

            {boutiques.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-end justify-between pb-2.5 border-b border-[var(--border-light)]">
                  <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">Boutiques populaires</h2>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {boutiques.map((b) => (
                    <div
                      key={b.id}
                      onClick={() => { setBoutiqueSelectionneeId(b.id); setVue('boutique'); }}
                      className="bg-[var(--bg-card)] p-3 rounded-2xl border border-[var(--border-light)] hover:border-[#ef233c]/50 cursor-pointer flex items-center gap-2.5"
                    >
                      <div className="w-10 h-10 rounded-xl bg-[var(--brand-soft)] overflow-hidden flex items-center justify-center shrink-0">
                        {b.logo ? <img src={b.logo} alt="" className="w-full h-full object-cover" /> : <Store className="w-5 h-5 text-[#ef233c]" />}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-xs sm:text-sm truncate">{safeTxt(b?.nom)}</p>
                        <p className="text-[11px] text-[var(--text-muted)] truncate">{safeTxt(b?.ville)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      {/* Bandeau défilant info marketplace en bas comme sur la capture */}
      <div className="bg-[#f5e7a3] text-[#18181b] text-xs font-semibold py-1.5 px-3 overflow-hidden whitespace-nowrap border-t border-black/10">
        <div className="max-w-7xl mx-auto truncate">
          • {BRAND} Madagascar : Paiement sécurisé Orange Money, MVola, Airtel Money & livraison rapide sur Antananarivo, Mahajanga, Toamasina, Antsirabe, Fianarantsoa, Toliara et Antsiranana.
        </div>
      </div>

      <footer className="bg-[var(--bg-surface)] border-t border-[var(--border-light)] py-6 px-4 pb-24 md:pb-6 text-xs text-[var(--text-muted)]">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-4">
          <LogoMarque onClick={() => setVue('accueil')} />
          <p>© {new Date().getFullYear()} {BRAND} — Marketplace Madagascar</p>
        </div>
      </footer>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--bg-surface)] border-t border-[var(--border-light)] px-2 py-1.5">
        <div className="grid grid-cols-5 items-center text-[10px] font-semibold">
          <button
            onClick={() => { setCategorieFiltre('Toutes'); setVue('accueil'); }}
            className={`flex flex-col items-center py-1 ${vue === 'accueil' ? 'text-[#ef233c] font-extrabold' : 'text-[var(--text-muted)]'}`}
          >
            <span>Accueil</span>
          </button>

          <button
            onClick={() => setVue('catalogue')}
            className={`flex flex-col items-center py-1 ${vue === 'catalogue' ? 'text-[#ef233c] font-extrabold' : 'text-[var(--text-muted)]'}`}
          >
            <span>Annonces</span>
          </button>

          <button
            onClick={() => setVue('promotions')}
            className="flex flex-col items-center py-1"
          >
            <span className="px-3 py-1 rounded-full bg-[#ef233c] text-white text-[10px] font-extrabold shadow">Promotion</span>
          </button>

          <button
            onClick={() => setVue('panier')}
            className={`relative flex flex-col items-center py-1 ${vue === 'panier' ? 'text-[#ef233c] font-extrabold' : 'text-[var(--text-muted)]'}`}
          >
            <span className="relative inline-flex items-center justify-center">
              <span>Panier</span>
              {(Array.isArray(panier) ? panier : []).reduce((s, i) => s + (Number(i?.quantite) || 0), 0) > 0 && (
                <span className="ml-1 px-1.5 rounded-full bg-[#ef233c] text-white text-[9px] font-extrabold">
                  {(Array.isArray(panier) ? panier : []).reduce((s, i) => s + (Number(i?.quantite) || 0), 0)}
                </span>
              )}
            </span>
          </button>

          <button
            onClick={() => { if (utilisateurActif) { setMenuCompteOuvert(true); } else { setVue('auth'); } }}
            className={`flex flex-col items-center py-1 ${vue === 'client' || vue === 'auth' ? 'text-[#ef233c] font-extrabold' : 'text-[var(--text-muted)]'}`}
          >
            <span>{utilisateurActif ? utilisateurActif.nom.split(' ')[0] : 'Compte'}</span>
          </button>
        </div>
      </nav>

      {menuCompteOuvert && utilisateurActif && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]">
          <div className="w-[84%] max-w-sm h-full bg-[var(--bg-surface)] text-[var(--text-main)] shadow-2xl border-l border-[var(--border-light)] flex flex-col overflow-y-auto">
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-[var(--border-light)]">
              <span className="text-xs font-extrabold tracking-wider uppercase text-[#ef233c]">MON COMPTE</span>
              <button
                type="button"
                aria-label="Fermer Mon compte"
                onClick={() => setMenuCompteOuvert(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[var(--bg-card)] text-lg font-bold"
              >
                ×
              </button>
            </div>

            <div className="p-4 space-y-4 flex-1 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="p-3.5 rounded-2xl border border-[var(--border-light)] bg-[var(--bg-card)]">
                  <div className="font-extrabold text-sm">{utilisateurActif.nom}</div>
                  <div className="text-[11px] uppercase tracking-wide opacity-70 mt-0.5">
                    {utilisateurActif.role}
                  </div>
                </div>

                <div className="rounded-2xl border border-[var(--border-light)] bg-[var(--bg-card)] divide-y divide-[var(--border-light)] overflow-hidden text-sm">
                  <button
                    type="button"
                    onClick={() => { setMenuCompteOuvert(false); setOngletVendeur('produits'); setVue('vendeur'); }}
                    className="w-full text-left px-4 py-3 hover:bg-[var(--bg-surface)] font-medium"
                  >
                    Ma boutique (Produits)
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMenuCompteOuvert(false); setOngletVendeur('commandes'); setVue('vendeur'); }}
                    className="w-full text-left px-4 py-3 hover:bg-[var(--bg-surface)] font-medium"
                  >
                    Commandes
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMenuCompteOuvert(false); setOngletClient('commandes'); setVue('client'); }}
                    className="w-full text-left px-4 py-3 hover:bg-[var(--bg-surface)] font-medium"
                  >
                    Mon profil
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMenuCompteOuvert(false); setOngletVendeur('parametres'); setVue('vendeur'); }}
                    className="w-full text-left px-4 py-3 hover:bg-[var(--bg-surface)] font-medium"
                  >
                    Paramètres
                  </button>
                  {utilisateurActif.role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => { setMenuCompteOuvert(false); setVue('admin'); }}
                      className="w-full text-left px-4 py-3 hover:bg-[var(--bg-surface)] font-bold text-[#ef233c]"
                    >
                      Administration
                    </button>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMenuCompteOuvert(false);
                  setUtilisateurActif(null);
                  setVue('accueil');
                }}
                className="w-full mt-4 py-2.5 px-4 rounded-xl border border-[#ef233c]/40 text-[#ef233c] hover:bg-[#ef233c]/10 text-xs font-extrabold flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Déconnexion</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
