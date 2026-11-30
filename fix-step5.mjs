import fs from "fs";

const filePath = "src/App.jsx";
let content = fs.readFileSync(filePath, "utf8");

// 1. Retirer le bloc bouton Outils complet (incluant sa fermeture </div>)
const toolsBtnBlockWithClose = `            <div className="relative">
              <button
                onClick={() => setMenuOutilsOuvert((v) => !v)}
                className="h-8 sm:h-9 px-2.5 sm:px-3 rounded-full bg-[var(--bg-card)] border border-[var(--border-light)] flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-bold text-[var(--text-main)] hover:border-[#ef233c]/50 shrink-0"
              >
                <span className="grid grid-cols-2 gap-0.5">
                  <span className="w-1.5 h-1.5 rounded-[2px] bg-[#ef233c]" />
                  <span className="w-1.5 h-1.5 rounded-[2px] bg-[#ef233c]" />
                  <span className="w-1.5 h-1.5 rounded-[2px] bg-[#ef233c]" />
                  <span className="w-1.5 h-1.5 rounded-[2px] bg-[#ef233c]" />
                </span>
                <span>Outils</span>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              </button>
            </div>`;

if (!content.includes(toolsBtnBlockWithClose)) {
  console.error("Bloc bouton Outils avec </div> introuvable.");
  process.exit(1);
}
content = content.replace(toolsBtnBlockWithClose, "");

// 2. Retirer la barre d'onglets en double dans l'espace vendeur
const vendorTabsBlock = `          <div className="flex flex-wrap gap-2">
            {[
              { id: 'apercu', label: 'Tableau de bord' },
              { id: 'produits', label: \`Produits (\${mesProduits.length})\` },
              { id: 'publier', label: '+ Publier' },
              { id: 'commandes', label: \`Commandes (\${mesCommandesVendeur.length})\` },
              { id: 'parametres', label: 'Paramètres' }
            ].map((t) => (
              <button key={t.id} onClick={() => setOngletVendeur(t.id)} className={\`px-4 py-2 rounded-xl text-xs font-bold \${ongletVendeur === t.id ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-700'}\`}>
                {t.label}
              </button>
            ))}
          </div>`;

if (!content.includes(vendorTabsBlock)) {
  console.error("Bloc onglets vendeur introuvable.");
  process.exit(1);
}
content = content.replace(vendorTabsBlock, "");

fs.writeFileSync(filePath, content, "utf8");
console.log("Correction Étape 5 appliquée !");
