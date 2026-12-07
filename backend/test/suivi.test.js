// US41 + US42 : historique des simulations et score de risque (Prisma simulé). Lancer avec : npm test
const test = require('node:test');
const assert = require('node:assert/strict');

const prismaPath = require.resolve('../src/lib/prisma');
let envois = [];
let tentatives = [];
const fakePrisma = {
  envoi: {
    findMany: async ({ where, orderBy }) => {
      const lignes = envois.filter((e) => e.utilisateurId === where.utilisateurId && e.dateEnvoi && !e.erreurEnvoi);
      if (orderBy) lignes.sort((a, b) => b.dateEnvoi - a.dateEnvoi || b.id - a.id);
      return lignes.map((e) => ({ ...e, campagne: { nom: e.campagneNom } }));
    },
  },
  tentativeQuiz: { findMany: async ({ where }) => tentatives.filter((t) => t.utilisateurId === where.utilisateurId) },
};
require.cache[prismaPath] = { id: prismaPath, filename: prismaPath, loaded: true, exports: fakePrisma };
const suivi = require('../src/modules/suivi/suivi.service');

const envoi = (id, utilisateurId, jour, clique = false, extra = {}) => ({
  id, utilisateurId, campagneNom: `C${id}`, dateEnvoi: new Date(2026, 10, jour), erreurEnvoi: null, clique, dateClic: clique ? new Date(2026, 10, jour, 10) : null, ...extra,
});
test.beforeEach(() => { envois = []; tentatives = []; });

test('US41 : historique trié du plus récent au plus ancien, uniquement mes simulations reçues', async () => {
  envois = [
    envoi(1, 1, 5), envoi(2, 1, 12, true), envoi(3, 2, 20, true),               // 3 appartient à un autre employé
    envoi(4, 1, 8, false, { erreurEnvoi: 'SMTP' }), envoi(5, 1, 9, false, { dateEnvoi: null }), // échec / pas encore envoyé
  ];
  const h = await suivi.mesSimulations(1);
  assert.deepEqual(h.map((x) => x.id), [2, 1]);
  assert.equal(h[0].campagne, 'C2');
  assert.equal(h[0].clique, true);
  assert.equal(h[1].clique, false);
  assert.ok(h[0].dateReception instanceof Date);
});

test('US41 : aucun envoi -> liste vide', async () => {
  assert.deepEqual(await suivi.mesSimulations(1), []);
});

test('US42 : score = 0 si aucun clic et tous les quiz réussis', () => {
  assert.deepEqual(suivi.calculerRisque({ recus: 4, cliques: 0, passes: 2, reussis: 2 }), { score: 0, niveau: 'FAIBLE' });
});

test('US42 : score = 100 si tout est cliqué et tous les quiz échoués', () => {
  assert.deepEqual(suivi.calculerRisque({ recus: 3, cliques: 3, passes: 2, reussis: 0 }), { score: 100, niveau: 'ELEVE' });
});

test('US42 : pondération 70 % simulations / 30 % quiz', () => {
  // clics 50 % -> 35 ; quiz échoués 100 % -> 30 ; total 65
  assert.equal(suivi.calculerRisque({ recus: 2, cliques: 1, passes: 1, reussis: 0 }).score, 65);
});

test('US42 : une composante absente est ignorée (poids renormalisés)', () => {
  assert.equal(suivi.calculerRisque({ recus: 4, cliques: 1, passes: 0, reussis: 0 }).score, 25); // seulement les simulations
  assert.equal(suivi.calculerRisque({ recus: 0, cliques: 0, passes: 4, reussis: 1 }).score, 75);  // seulement les quiz
});

test('US42 : S/O (null) sans aucune donnée', () => {
  assert.deepEqual(suivi.calculerRisque({ recus: 0, cliques: 0, passes: 0, reussis: 0 }), { score: null, niveau: null });
});

test('US42 : seuils des niveaux (33 faible, 34 moyen, 66 moyen, 67 élevé)', () => {
  assert.equal(suivi.niveauRisque(33), 'FAIBLE');
  assert.equal(suivi.niveauRisque(34), 'MOYEN');
  assert.equal(suivi.niveauRisque(66), 'MOYEN');
  assert.equal(suivi.niveauRisque(67), 'ELEVE');
  assert.equal(suivi.niveauRisque(null), null);
});

test('US42 : monRisque est recalculé après une nouvelle simulation ou un nouveau quiz', async () => {
  envois = [envoi(1, 1, 5, true)];
  tentatives = [{ utilisateurId: 1, score: 8, total: 10 }];
  const avant = await suivi.monRisque(1);
  assert.equal(avant.simulations.recus, 1);
  assert.equal(avant.simulations.tauxClic, 100);
  assert.equal(avant.quiz.tauxReussite, 100);
  assert.equal(avant.score, 70);
  envois.push(envoi(2, 1, 6, false));          // nouvelle simulation sans clic
  tentatives.push({ utilisateurId: 1, score: 3, total: 10 }); // nouveau quiz raté
  const apres = await suivi.monRisque(1);
  assert.equal(apres.simulations.tauxClic, 50);
  assert.equal(apres.quiz.tauxReussite, 50);
  assert.equal(apres.score, 50); // 70 × 0,5 + 30 × 0,5 = 50
  assert.equal(apres.niveau, 'MOYEN');
});

test('US42 : seuil de réussite des quiz à 70 % et tentatives sans total ignorées', async () => {
  tentatives = [{ utilisateurId: 1, score: 7, total: 10 }, { utilisateurId: 1, score: 6, total: 10 }, { utilisateurId: 1, score: 0, total: 0 }];
  const r = await suivi.monRisque(1);
  assert.equal(r.quiz.passes, 2);
  assert.equal(r.quiz.reussis, 1);
});

test('US42 : la formule est fournie pour être affichée dans l’interface', async () => {
  const r = await suivi.monRisque(1);
  assert.equal(r.score, null);
  assert.match(r.formule.description, /70 %/);
  assert.deepEqual(r.formule.seuils, { moyen: 34, eleve: 67 });
});
