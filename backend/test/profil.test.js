// US03 : tests du profil (Prisma est simulé). Lancer avec : npm test
const test = require('node:test');
const assert = require('node:assert/strict');

const prismaPath = require.resolve('../src/lib/prisma');
let users;
const fresh = () => [
  { id: 1, prenom: 'Jasser', nom: 'Salhi', email: 'jasser@acme.tn', role: 'EMPLOYE', mdpTemporaire: false, departementId: 7, motDePasse: 'HASH' },
  { id: 2, prenom: 'Anas', nom: 'Eleuch', email: 'Anas@acme.tn', role: 'EMPLOYE', mdpTemporaire: false, departementId: null, motDePasse: 'HASH' },
];
const departements = { 7: { nom: 'Finance' } };
const projeter = (u, select) => {
  const out = {};
  for (const k of Object.keys(select)) {
    if (k === 'departement') out.departement = u.departementId ? departements[u.departementId] : null;
    else out[k] = u[k];
  }
  return out;
};
let lastUpdate;
const fakePrisma = {
  utilisateur: {
    findUnique: async ({ where, select }) => { const u = users.find((x) => x.id === where.id); return u ? projeter(u, select) : null; },
    findFirst: async ({ where }) => users.find((u) => u.id !== where.NOT.id && u.email.toLowerCase() === where.email.equals.toLowerCase()) ?? null,
    update: async ({ where, data, select }) => {
      lastUpdate = data;
      const u = users.find((x) => x.id === where.id);
      Object.assign(u, data);
      return projeter(u, select);
    },
  },
};
require.cache[prismaPath] = { id: prismaPath, filename: prismaPath, loaded: true, exports: fakePrisma };
const profil = require('../src/modules/profil/profil.service');

test.beforeEach(() => { users = fresh(); lastUpdate = null; });

test('obtenirProfil : nom, prénom, email, rôle et département', async () => {
  const p = await profil.obtenirProfil(1);
  assert.equal(p.prenom, 'Jasser');
  assert.equal(p.role, 'EMPLOYE');
  assert.equal(p.departement, 'Finance');
  assert.equal((await profil.obtenirProfil(2)).departement, null);
  assert.equal('motDePasse' in p, false);
});

test('obtenirProfil : 404 si inconnu', async () => {
  await assert.rejects(() => profil.obtenirProfil(99), (e) => e.status === 404);
});

test('modifierProfil : enregistre et renvoie immédiatement les nouvelles valeurs', async () => {
  const p = await profil.modifierProfil(1, { prenom: '  Jasser ', nom: 'Salhi-Ben', email: ' j.salhi@acme.tn ' });
  assert.equal(p.nom, 'Salhi-Ben');
  assert.equal(p.email, 'j.salhi@acme.tn');
  assert.equal(p.departement, 'Finance');
});

test('modifierProfil : seuls prénom, nom et email sont écrits (rôle, département, mot de passe ignorés)', async () => {
  await profil.modifierProfil(1, { prenom: 'A', nom: 'B', email: 'a@b.tn', role: 'ADMIN', departementId: 99, motDePasse: 'x', entrepriseId: 5 });
  assert.deepEqual(Object.keys(lastUpdate).sort(), ['email', 'nom', 'prenom']);
  assert.equal(users[0].role, 'EMPLOYE');
});

test('modifierProfil : email invalide refusé avec un message explicite', async () => {
  for (const email of ['abc', 'a@b', 'a b@c.tn', '@x.tn', '']) {
    await assert.rejects(() => profil.modifierProfil(1, { prenom: 'A', nom: 'B', email }), (e) => e.status === 400 && /e-mail/.test(e.message));
  }
});

test('modifierProfil : email déjà utilisé (casse ignorée) -> 409', async () => {
  await assert.rejects(() => profil.modifierProfil(1, { prenom: 'A', nom: 'B', email: 'anas@ACME.tn' }), (e) => e.status === 409 && /déjà utilisée/.test(e.message));
});

test('modifierProfil : garder son propre email est autorisé', async () => {
  const p = await profil.modifierProfil(2, { prenom: 'Anas', nom: 'Eleuch', email: 'Anas@acme.tn' });
  assert.equal(p.email, 'Anas@acme.tn');
});

test('modifierProfil : nom et prénom obligatoires, 100 caractères maximum, types stricts', async () => {
  await assert.rejects(() => profil.modifierProfil(1, { prenom: ' ', nom: 'B', email: 'a@b.tn' }), (e) => e.status === 400);
  await assert.rejects(() => profil.modifierProfil(1, { prenom: 'A', nom: '', email: 'a@b.tn' }), (e) => e.status === 400);
  await assert.rejects(() => profil.modifierProfil(1, { prenom: 'A'.repeat(101), nom: 'B', email: 'a@b.tn' }), (e) => e.status === 400);
  await assert.rejects(() => profil.modifierProfil(1, { prenom: 1, nom: ['x'], email: {} }), (e) => e.status === 400);
  await assert.rejects(() => profil.modifierProfil(1, undefined), (e) => e.status === 400);
});
