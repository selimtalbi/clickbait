// US43 : taux de complétion par cours (Prisma simulé). Lancer avec : npm test
const test = require('node:test');
const assert = require('node:assert/strict');

const prismaPath = require.resolve('../src/lib/prisma');
const db = {};
const reset = () => {
  db.departements = [{ id: 1, entrepriseId: 1, nom: 'Finance' }, { id: 2, entrepriseId: 1, nom: 'RH' }, { id: 9, entrepriseId: 2, nom: 'Autre' }];
  db.employes = [
    { id: 1, nom: 'Ben', prenom: 'Ali', email: 'ali@a.tn', entrepriseId: 1, role: 'EMPLOYE', actif: true, departementId: 1 },
    { id: 2, nom: 'Gharbi', prenom: 'Sara', email: 'sara@a.tn', entrepriseId: 1, role: 'EMPLOYE', actif: true, departementId: 1 },
    { id: 3, nom: 'Trabelsi', prenom: 'Omar', email: 'omar@a.tn', entrepriseId: 1, role: 'EMPLOYE', actif: true, departementId: 2 },
    { id: 4, nom: 'Parti', prenom: 'Zied', email: 'zied@a.tn', entrepriseId: 1, role: 'EMPLOYE', actif: false, departementId: 1 },
    { id: 5, nom: 'Chef', prenom: 'Amel', email: 'amel@a.tn', entrepriseId: 1, role: 'MANAGER', actif: true, departementId: null },
    { id: 6, nom: 'Voisin', prenom: 'Kais', email: 'kais@b.tn', entrepriseId: 2, role: 'EMPLOYE', actif: true, departementId: 9 },
  ];
  db.cours = [
    { id: 1, titre: 'Phishing', sections: [{ id: 10 }, { id: 11 }] },
    { id: 2, titre: 'Mots de passe', sections: [{ id: 20 }] },
    { id: 3, titre: 'Vide', sections: [] },
  ];
  db.progressions = [
    { utilisateurId: 1, sectionId: 10 }, { utilisateurId: 1, sectionId: 11 }, { utilisateurId: 1, sectionId: 20 }, // Ali : tout terminé
    { utilisateurId: 2, sectionId: 10 },                                                                           // Sara : cours 1 à moitié
    { utilisateurId: 4, sectionId: 10 }, { utilisateurId: 4, sectionId: 11 },                                       // inactif : ignoré
    { utilisateurId: 6, sectionId: 10 }, { utilisateurId: 6, sectionId: 11 },                                       // autre entreprise : ignoré
  ];
};
const fakePrisma = {
  departement: { findFirst: async ({ where }) => db.departements.find((d) => d.id === where.id && d.entrepriseId === where.entrepriseId) ?? null },
  utilisateur: {
    findMany: async ({ where }) => db.employes
      .filter((u) => u.entrepriseId === where.entrepriseId && u.role === where.role && u.actif === where.actif && (where.departementId === undefined || u.departementId === where.departementId))
      .sort((a, b) => a.nom.localeCompare(b.nom))
      .map((u) => ({ id: u.id, nom: u.nom, prenom: u.prenom, email: u.email, departement: db.departements.find((d) => d.id === u.departementId) ? { nom: db.departements.find((d) => d.id === u.departementId).nom } : null })),
  },
  cours: { findMany: async () => db.cours },
  progressionSection: { findMany: async ({ where }) => db.progressions.filter((p) => where.utilisateurId.in.includes(p.utilisateurId)) },
};
require.cache[prismaPath] = { id: prismaPath, filename: prismaPath, loaded: true, exports: fakePrisma };
const service = require('../src/modules/completion/completion.service');
const controller = require('../src/modules/completion/completion.controller');
const rapports = require('../src/modules/rapports/rapports.service');

test.beforeEach(reset);

test('taux par cours = employés ayant terminé ÷ employés actifs de l’entreprise', async () => {
  const r = await service.resume(1);
  assert.equal(r.totalEmployes, 3); // inactif, manager et autre entreprise exclus
  assert.deepEqual(r.cours.map((c) => [c.id, c.termines, c.taux]), [[1, 1, 33.3], [2, 1, 33.3]]);
  assert.equal(r.cours.find((c) => c.id === 3), undefined); // cours sans section ignoré
});

// Ce test ne s'exécute que si le calcul partagé du tableau de bord (rapports.service.calculerCompletion) existe dans votre projet.
test('le taux global est identique au taux de complétion du tableau de bord (US44)', { skip: typeof rapports.calculerCompletion !== 'function' }, async () => {
  const r = await service.resume(1);
  const ids = db.employes.filter((e) => e.entrepriseId === 1 && e.role === 'EMPLOYE' && e.actif).map((e) => e.id);
  const dash = rapports.calculerCompletion(ids, db.cours.map((c) => ({ id: c.id, sectionIds: c.sections.map((s) => s.id) })), db.progressions);
  assert.equal(r.global.taux, dash.tauxCompletion);
  assert.equal(r.global.termines, dash.completionsTerminees);
  assert.equal(r.global.possibles, dash.completionsPossibles);
});

test('filtre par département : le dénominateur devient les employés du département', async () => {
  const r = await service.resume(1, 1);
  assert.equal(r.totalEmployes, 2);
  assert.equal(r.departement.nom, 'Finance');
  assert.deepEqual(r.cours.map((c) => [c.id, c.termines, c.taux]), [[1, 1, 50], [2, 1, 50]]);
});

test('département d’une autre entreprise ou inconnu -> 404', async () => {
  await assert.rejects(() => service.resume(1, 9), (e) => e.status === 404);
  await assert.rejects(() => service.resume(1, 999), (e) => e.status === 404);
});

test('liste des employés n’ayant pas terminé un cours, avec leur avancement', async () => {
  const r = await service.nonTermines(1, 1);
  assert.deepEqual(r.employes.map((e) => e.id), [2, 3]); // trié par nom : Gharbi, Trabelsi
  assert.deepEqual(r.employes.map((e) => [e.sectionsFaites, e.sectionsTotal]), [[1, 2], [0, 2]]);
  assert.equal(r.employes[0].departement, 'Finance');
  const filtre = await service.nonTermines(1, 1, 2);
  assert.deepEqual(filtre.employes.map((e) => e.id), [3]);
});

test('cours inconnu ou sans section -> 404', async () => {
  await assert.rejects(() => service.nonTermines(1, 3), (e) => e.status === 404);
  await assert.rejects(() => service.nonTermines(1, 99), (e) => e.status === 404);
});

test('aucun employé -> taux null (S/O) et aucune division par zéro', async () => {
  db.employes = [];
  const r = await service.resume(1);
  assert.equal(r.totalEmployes, 0);
  assert.ok(r.cours.every((c) => c.taux === null));
  assert.equal(r.global.taux, null);
});

test('contrôleur : 403 sans entreprise, 400 pour un paramètre invalide, entreprise lue dans le jeton', async () => {
  const res = { json(v) { this.body = v; } };
  await assert.rejects(() => controller.resume({ user: { entrepriseId: null }, query: {} }, res), (e) => e.status === 403);
  await assert.rejects(() => controller.resume({ user: { entrepriseId: 1 }, query: { departementId: 'abc' } }, res), (e) => e.status === 400);
  await assert.rejects(() => controller.nonTermines({ user: { entrepriseId: 1 }, params: { id: '0' }, query: {} }, res), (e) => e.status === 400);
  await controller.resume({ user: { entrepriseId: 1 }, query: { entrepriseId: '2' } }, res); // le paramètre est ignoré
  assert.equal(res.body.totalEmployes, 3);
});
