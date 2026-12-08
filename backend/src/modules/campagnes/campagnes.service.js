const crypto = require('crypto');
const prisma = require('../../lib/prisma');
const HttpError = require('../../utils/httpError');
const { envoyer } = require('../../utils/mailer');

// US22 + US26 : mêmes règles de validation pour créer ET pour modifier une campagne.
// Renvoie le nom nettoyé, le modèle choisi et la liste des employés ciblés.
async function validerSaisie(entrepriseId, { nom, modeleEmailId, departementIds } = {}) {
  // 1. Nom : obligatoire, 100 caractères maximum
  const name = (typeof nom === 'string' ? nom : '').trim().replace(/\s+/g, ' ');
  if (!name) throw new HttpError(400, 'Le nom de la campagne est obligatoire.');
  if (name.length > 100) throw new HttpError(400, 'Le nom est trop long (100 caractères maximum).');

  // 2. Modèle d'email : il doit exister
  const modeleId = Number(modeleEmailId);
  if (!Number.isInteger(modeleId) || modeleId <= 0) throw new HttpError(400, "Choisissez un modèle d'email.");
  const modele = await prisma.modeleEmail.findUnique({ where: { id: modeleId }, select: { id: true } });
  if (!modele) throw new HttpError(400, "Ce modèle d'email n'existe pas.");

  // 3. Départements : au moins un, et tous de MON entreprise
  const demandes = Array.isArray(departementIds) ? departementIds.map(Number) : [];
  if (demandes.length === 0) throw new HttpError(400, 'Choisissez au moins un département.');
  if (demandes.some((id) => !Number.isInteger(id) || id <= 0)) throw new HttpError(400, 'Départements invalides.');
  const ids = [...new Set(demandes)];
  const trouves = await prisma.departement.findMany({
    where: { id: { in: ids }, entrepriseId }, // critère 4 : jamais un département d'une autre entreprise
    select: { id: true },
  });
  if (trouves.length !== ids.length) {
    throw new HttpError(400, 'Un des départements choisis est introuvable dans votre entreprise.');
  }

  // 4. Employés ciblés : mêmes règles que le compteur de la page Départements
  const employes = await prisma.utilisateur.findMany({
    where: { entrepriseId, role: 'EMPLOYE', actif: true, departementId: { in: ids } },
    select: { id: true },
  });
  if (employes.length === 0) throw new HttpError(400, 'Aucun employé actif dans les départements choisis.');

  return { name, modeleId, employes };
}

// US22 : crée une campagne en BROUILLON + une ligne d'envoi par employé ciblé.
// Rien n'est envoyé ici (c'est US24). Le statut vaut BROUILLON par défaut (schema.prisma).
async function createCampaign(entrepriseId, saisie = {}) {
  const { name, modeleId, employes } = await validerSaisie(entrepriseId, saisie);

  // 5. Tout ou rien : la campagne ET ses envois sont créés dans une seule opération
  const campagne = await prisma.campagne.create({
    data: {
      entrepriseId,
      modeleEmailId: modeleId,
      nom: name,
      envois: {
        create: employes.map((e) => ({
          utilisateurId: e.id,
          lienUnique: crypto.randomBytes(16).toString('hex'), // jeton aléatoire, impossible à deviner
        })),
      },
    },
    select: { id: true, nom: true, statut: true, modeleEmailId: true },
  });

  return { ...campagne, nombreCibles: employes.length };
}

// ---- US26 : modifier une campagne non lancée ----

// Critère 1 : seules ces campagnes se modifient. Dès qu'elle est lancée, elle est verrouillée.
const STATUTS_MODIFIABLES = ['BROUILLON', 'PROGRAMMEE'];

// Sert à pré-remplir le formulaire. Les départements cochés ne sont pas stockés tels quels :
// on les retrouve grâce aux départements des employés ciblés (aucune migration nécessaire).
async function getCampaign(entrepriseId, id) {
  const campagne = await prisma.campagne.findFirst({
    where: { id, entrepriseId }, // jamais la campagne d'une autre entreprise
    select: {
      id: true,
      nom: true,
      statut: true,
      modeleEmailId: true,
      dateProgrammation: true,
      envois: {
        where: envoisActifs,
        select: { utilisateur: { select: { departementId: true } } },
      },
    },
  });
  if (!campagne) throw new HttpError(404, 'Campagne introuvable.');

  const departementIds = [
    ...new Set(campagne.envois.map((e) => e.utilisateur.departementId).filter((d) => d !== null)),
  ];
  return {
    id: campagne.id,
    nom: campagne.nom,
    statut: campagne.statut,
    modeleEmailId: campagne.modeleEmailId,
    dateProgrammation: campagne.dateProgrammation,
    departementIds,
    nombreCibles: campagne.envois.length,
    modifiable: STATUTS_MODIFIABLES.includes(campagne.statut),
  };
}

// Critères 1 et 2 : modifie nom, modèle et cibles d'une campagne non lancée, avec les règles de US22.
async function updateCampaign(entrepriseId, id, saisie = {}) {
  const existante = await prisma.campagne.findFirst({
    where: { id, entrepriseId },
    select: { id: true, statut: true },
  });
  if (!existante) throw new HttpError(404, 'Campagne introuvable.');
  if (!STATUTS_MODIFIABLES.includes(existante.statut)) {
    throw new HttpError(409, "Cette campagne est déjà lancée : elle n'est plus modifiable.");
  }

  const { name, modeleId, employes } = await validerSaisie(entrepriseId, saisie);
  const cibles = employes.map((e) => e.id);

  // Tout ou rien : si une étape échoue, rien n'est modifié.
  await prisma.$transaction(async (tx) => {
    // « Je modifie seulement si elle n'est pas lancée », en une seule opération.
    // Si le lancement arrive en même temps, un seul des deux gagne (count = 0 pour l'autre).
    const verrou = await tx.campagne.updateMany({
      where: { id, entrepriseId, statut: { in: STATUTS_MODIFIABLES } },
      data: { nom: name, modeleEmailId: modeleId },
    });
    if (verrou.count === 0) {
      throw new HttpError(409, "Cette campagne est déjà lancée : elle n'est plus modifiable.");
    }

    // On retire les envois des employés qui ne sont plus ciblés (rien n'est encore envoyé)...
    await tx.envoi.deleteMany({
      where: { campagneId: id, dateEnvoi: null, utilisateurId: { notIn: cibles } },
    });
    // ... et on ajoute ceux des nouveaux. Les employés déjà ciblés gardent leur envoi (et leur lien).
    const deja = await tx.envoi.findMany({ where: { campagneId: id }, select: { utilisateurId: true } });
    const dejaCibles = new Set(deja.map((e) => e.utilisateurId));
    const nouveaux = cibles.filter((uid) => !dejaCibles.has(uid));
    if (nouveaux.length > 0) {
      await tx.envoi.createMany({
        data: nouveaux.map((uid) => ({
          campagneId: id,
          utilisateurId: uid,
          lienUnique: crypto.randomBytes(16).toString('hex'),
        })),
      });
    }
  });

  return { id, nom: name, statut: existante.statut, modeleEmailId: modeleId, nombreCibles: cibles.length };
}

// ---- US27 : supprimer une campagne ----

// Une campagne déjà en cours garde ses statistiques : elle ne peut plus être supprimée.
// Les envois associés sont supprimés automatiquement par la relation Prisma (onDelete: Cascade).
async function deleteCampaign(entrepriseId, id) {
  // Une seule suppression conditionnelle : si le lancement arrive en même temps,
  // la première des deux opérations qui verrouille la campagne gagne.
  const suppression = await prisma.campagne.deleteMany({
    where: { id, entrepriseId, statut: { not: 'EN_COURS' } },
  });
  if (suppression.count === 1) return { id };

  // count = 0 : soit l'id n'est pas dans cette entreprise, soit il vient d'être lancé.
  // On lit uniquement pour choisir la réponse, jamais pour autoriser la suppression.
  const campagne = await prisma.campagne.findFirst({
    where: { id, entrepriseId }, // jamais la campagne d'une autre entreprise
    select: { statut: true },
  });
  if (!campagne) throw new HttpError(404, 'Campagne introuvable.');
  throw new HttpError(409, 'Une campagne en cours ne peut pas être supprimée.');
}

// US34 : fermeture manuelle atomique d'une campagne en cours.
async function terminerCampagne(entrepriseId, id) {
  const resultat = await prisma.campagne.updateMany({ where: { id, entrepriseId, statut: 'EN_COURS' }, data: { statut: 'TERMINEE' } });
  if (resultat.count === 0) {
    const campagne = await prisma.campagne.findFirst({ where: { id, entrepriseId }, select: { statut: true } });
    if (!campagne) throw new HttpError(404, 'Campagne introuvable.');
    throw new HttpError(409, 'Seule une campagne en cours peut \u00eatre termin\u00e9e.');
  }
  const campagne = await prisma.campagne.findFirst({ where: { id, entrepriseId }, select: { id: true, nom: true } });
  return { ...campagne, statut: 'TERMINEE' };
}

// ---- US28 : programmer une campagne ----

function lireDateProgrammation(value, maintenant = new Date()) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new HttpError(400, "La date doit être postérieure à l'heure actuelle.");
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime()) || date <= maintenant) {
    throw new HttpError(400, "La date doit être postérieure à l'heure actuelle.");
  }
  return date;
}

async function programmerCampagne(entrepriseId, id, saisie = {}, maintenant = new Date()) {
  const dateProgrammation = lireDateProgrammation(saisie.dateProgrammation, maintenant);
  const existante = await prisma.campagne.findFirst({
    where: { id, entrepriseId },
    select: { id: true, nom: true },
  });
  if (!existante) throw new HttpError(404, 'Campagne introuvable.');

  const nombreDestinataires = await prisma.envoi.count({
    where: { campagneId: id, ...envoisActifs },
  });
  if (nombreDestinataires === 0) {
    throw new HttpError(400, "Cette campagne n'a aucun destinataire actif.");
  }

  const programmation = await prisma.campagne.updateMany({
    where: { id, entrepriseId, statut: { in: ['BROUILLON', 'PROGRAMMEE'] } },
    data: { statut: 'PROGRAMMEE', dateProgrammation },
  });
  if (programmation.count === 0) {
    const campagne = await prisma.campagne.findFirst({ where: { id, entrepriseId }, select: { statut: true } });
    if (!campagne) throw new HttpError(404, 'Campagne introuvable.');
    throw new HttpError(409, "Cette campagne est déjà lancée : elle ne peut plus être programmée.");
  }
  return { id, nom: existante.nom, statut: 'PROGRAMMEE', dateProgrammation };
}

async function annulerProgrammation(entrepriseId, id) {
  const existante = await prisma.campagne.findFirst({
    where: { id, entrepriseId },
    select: { id: true, nom: true },
  });
  if (!existante) throw new HttpError(404, 'Campagne introuvable.');

  const annulation = await prisma.campagne.updateMany({
    where: { id, entrepriseId, statut: 'PROGRAMMEE' },
    data: { statut: 'BROUILLON', dateProgrammation: null },
  });
  if (annulation.count === 0) {
    const campagne = await prisma.campagne.findFirst({ where: { id, entrepriseId }, select: { statut: true } });
    if (!campagne) throw new HttpError(404, 'Campagne introuvable.');
    throw new HttpError(409, "Cette campagne n'est pas programmée.");
  }
  return { id, nom: existante.nom, statut: 'BROUILLON' };
}

// US23 : un manager ne voit que les campagnes de son entreprise.
// L'id auto-incrémenté suit l'ordre de création, ce qui garde aussi la liste
// cohérente pour les anciennes données créées avant l'ajout de creeLe.
async function listCampaigns(entrepriseId) {
  return prisma.campagne.findMany({
    where: { entrepriseId },
    orderBy: [{ creeLe: 'desc' }, { id: 'desc' }],
    select: {
      id: true,
      nom: true,
      statut: true,
      creeLe: true,
      dateLancement: true,
      dateProgrammation: true,
      modeleEmail: { select: { nom: true } },
      _count: { select: { envois: { where: { utilisateur: { actif: true } } } } },
    },
  }).then((campagnes) => campagnes.map((campagne) => ({
    id: campagne.id,
    nom: campagne.nom,
    statut: campagne.statut,
    creeLe: campagne.creeLe,
    dateLancement: campagne.dateLancement,
    dateProgrammation: campagne.dateProgrammation,
    modeleNom: campagne.modeleEmail.nom,
    nombreCibles: campagne._count.envois,
  })));
}

// ---- US24 : lancer une campagne ----

// Adresse du site Angular : sert à fabriquer le lien de suivi de chaque employé.
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:4200';
// L'API est distincte du front : le client mail charge directement ce pixel public.
const API_PUBLIC_URL = (process.env.API_PUBLIC_URL || 'http://localhost:3000').replace(/\/$/, '');

// Seuls les employés actifs reçoivent l'email.
const envoisActifs = { utilisateur: { actif: true } };

// Remplace les « trous » du modèle par les vraies valeurs.
// Remplace {prenom} normalement, et transforme {lien} ou {lien:Texte affiché}
// en vrai lien HTML : le texte visible est différent de l'adresse réelle (technique de phishing classique).
function remplirHtml(texte, prenom, lien, pixel) {
  let corps = texte.replaceAll('{prenom}', prenom);
  corps = corps.replace(/\{lien(?::([^}]+))?\}/g, (_match, texteLien) => {
    const affiche = (texteLien || 'Cliquez ici').trim();
    return `<a href="${lien}" style="color:#003441;font-weight:700;">${affiche}</a>`;
  });
  corps = corps.replace(/\n/g, '<br>');
  return `<!DOCTYPE html><html><body style="font-family:sans-serif;font-size:15px;color:#1a1a1a;">${corps}<img src="${pixel}" width="1" height="1" alt="" style="display:none" /></body></html>`;
}

// La version texte reste lisible dans les clients qui ne rendent pas le HTML.
// Elle ne contient volontairement aucun pixel de suivi.
function remplirTexte(texte, prenom, lien) {
  let corps = texte.replaceAll('{prenom}', prenom);
  return corps.replace(/\{lien(?::([^}]+))?\}/g, (_match, texteLien) =>
    `${(texteLien || 'Cliquez ici').trim()} : ${lien}`,
  );
}

// Critère 1 : donne le nombre exact de destinataires, pour la fenêtre de confirmation.
async function apercuLancement(campagneId, entrepriseId) {
  const campagne = await prisma.campagne.findFirst({
    where: { id: campagneId, entrepriseId },
    select: { id: true, nom: true, statut: true, _count: { select: { envois: { where: envoisActifs } } } },
  });
  if (!campagne) throw new HttpError(404, 'Campagne introuvable.');
  return { id: campagne.id, nom: campagne.nom, statut: campagne.statut, nombreDestinataires: campagne._count.envois };
}

// Critères 2 à 5 : envoie un email par employé, passe la campagne à EN_COURS, note les erreurs.
async function lancerCampagne(campagneId, entrepriseId) {
  const campagne = await prisma.campagne.findFirst({
    where: { id: campagneId, entrepriseId }, // jamais la campagne d'une autre entreprise
    select: {
      id: true,
      nom: true,
      statut: true,
      modeleEmail: { select: { expediteur: true, objet: true, corps: true } },
      envois: {
        where: envoisActifs,
        select: { id: true, lienUnique: true, utilisateur: { select: { prenom: true, email: true } } },
      },
    },
  });
  if (!campagne) throw new HttpError(404, 'Campagne introuvable.');
  if (campagne.statut === 'PROGRAMMEE') {
    throw new HttpError(409, 'Annulez la programmation avant de lancer maintenant.');
  }
  if (campagne.envois.length === 0) throw new HttpError(400, "Cette campagne n'a aucun destinataire.");

  // Critère 4 : « passe à EN_COURS seulement si c'est encore BROUILLON », en une seule opération.
  // Si deux clics arrivent en même temps, un seul réussit (count = 1), l'autre reçoit 0.
  const verrou = await prisma.campagne.updateMany({
    where: { id: campagne.id, entrepriseId, statut: 'BROUILLON' },
    data: { statut: 'EN_COURS', dateLancement: new Date() },
  });
  if (verrou.count === 0) throw new HttpError(409, 'Cette campagne a déjà été lancée.');

  // US26 : une modification a pu changer les cibles juste avant le verrou. Maintenant que la campagne
  // est verrouillée (elle n'est plus modifiable), on relit la liste définitive des destinataires.
  const envois = await prisma.envoi.findMany({
    where: { campagneId: campagne.id, ...envoisActifs },
    select: { id: true, lienUnique: true, utilisateur: { select: { prenom: true, email: true } } },
  });

  const resultat = await envoyerEnvois(campagne, envois);
  return { id: campagne.id, nom: campagne.nom, statut: 'EN_COURS', ...resultat };
}

// US24 + US28 : une même boucle d'envoi, pour que les deux chemins gardent exactement
// les mêmes règles (un échec est enregistré et n'arrête pas les autres destinataires).
async function envoyerEnvois(campagne, envois) {
  const modele = campagne.modeleEmail;
  let envoyes = 0;
  let echecs = 0;

  // Critère 2 : un email par employé, avec son lien unique.
  for (const envoi of envois) {
    const lien = `${FRONTEND_URL}/verification/${envoi.lienUnique}`;
    const pixel = `${API_PUBLIC_URL}/api/ouverture/${envoi.lienUnique}.gif`;
    try {
      await envoyer({
        from: modele.expediteur,
        to: envoi.utilisateur.email,
        subject: modele.objet,
        html: remplirHtml(modele.corps, envoi.utilisateur.prenom, lien, pixel),
        text: remplirTexte(modele.corps, envoi.utilisateur.prenom, lien),
      });
      await prisma.envoi.update({ where: { id: envoi.id }, data: { dateEnvoi: new Date(), erreurEnvoi: null } });
      envoyes++;
    } catch (err) {
      // Critère 5 : on garde l'erreur et on continue avec les autres employés.
      await prisma.envoi.update({ where: { id: envoi.id }, data: { erreurEnvoi: String(err.message).slice(0, 500) } });
      echecs++;
    }
  }

  return { envoyes, echecs };
}

// Appelée seulement par le planificateur. Le verrou empêche deux ticks, une annulation
// ou une suppression de lancer deux fois la même campagne.
async function lancerCampagneProgrammee(campagneId, maintenant = new Date()) {
  const verrou = await prisma.campagne.updateMany({
    where: {
      id: campagneId,
      statut: 'PROGRAMMEE',
      dateProgrammation: { lte: maintenant },
      entreprise: { statut: 'ACTIVE' },
    },
    data: { statut: 'EN_COURS', dateLancement: maintenant },
  });
  if (verrou.count === 0) return null;

  const campagne = await prisma.campagne.findUnique({
    where: { id: campagneId },
    select: {
      id: true,
      nom: true,
      modeleEmail: { select: { expediteur: true, objet: true, corps: true } },
      envois: {
        where: envoisActifs,
        select: { id: true, lienUnique: true, utilisateur: { select: { prenom: true, email: true } } },
      },
    },
  });
  if (!campagne) return null;
  const resultat = await envoyerEnvois(campagne, campagne.envois);
  return { id: campagne.id, nom: campagne.nom, statut: 'EN_COURS', ...resultat };
}

function erreur(status, message) {
  const e = new Error(message);
  e.status = status; // ADAPT: use whatever your middleware/erreurs.js reads
  return e;
}

// Tenant isolation: a manager only sees campaigns of their own company. 404, not 403.
async function campagneDeLEntreprise(id, entrepriseId) {
  const campagne = await prisma.campagne.findFirst({
    where: { id, entrepriseId },
    select: { id: true, nom: true, statut: true },
  });
  if (!campagne) throw erreur(404, 'Campagne introuvable');
  return campagne;
}

// US30 : helper partag? avec US34, pour garder le m?me arrondi.
function calculerTauxClic(envoyes, pieges) {
  return envoyes === 0 ? null : Math.round((pieges / envoyes) * 1000) / 10;
}

async function evolution(entrepriseId) {
  const campagnes = await prisma.campagne.findMany({ where: { entrepriseId, statut: 'TERMINEE' }, orderBy: [{ dateLancement: 'asc' }, { id: 'asc' }], select: { id: true, nom: true, dateLancement: true } });
  if (campagnes.length === 0) return [];
  const ids = campagnes.map(c => c.id);
  const [sent, clicked] = await Promise.all([
    prisma.envoi.groupBy({ by: ['campagneId'], where: { campagneId: { in: ids }, dateEnvoi: { not: null }, erreurEnvoi: null }, _count: { _all: true } }),
    prisma.envoi.groupBy({ by: ['campagneId'], where: { campagneId: { in: ids }, dateEnvoi: { not: null }, erreurEnvoi: null, clique: true }, _count: { _all: true } }),
  ]);
  const sentById = new Map(sent.map(x => [x.campagneId, x._count._all]));
  const clicksById = new Map(clicked.map(x => [x.campagneId, x._count._all]));
  return campagnes.map(c => { const envoyes=sentById.get(c.id) ?? 0, pieges=clicksById.get(c.id) ?? 0; return { id:c.id, nom:c.nom, dateLancement:c.dateLancement, envoyes, pieges, tauxClic:calculerTauxClic(envoyes,pieges) }; });
}

// One definition shared by US29, US30 and US31, so they can never disagree.
const envoyesWhere = (campagneId) => ({ campagneId, dateEnvoi: { not: null }, erreurEnvoi: null });
const piegesWhere = (campagneId) => ({ ...envoyesWhere(campagneId), clique: true });
// Les clics historiques guérissent les données créées avant US32 : un clic implique une ouverture.
const ouvertsWhere = (campagneId) => ({ ...envoyesWhere(campagneId), OR: [{ ouvert: true }, { clique: true }] });

// US29 + US30
async function statistiques(campagneId, entrepriseId) {
  const campagne = await campagneDeLEntreprise(campagneId, entrepriseId);

  const [envoyes, echecs, pieges, emailsOuverts] = await Promise.all([
    prisma.envoi.count({ where: envoyesWhere(campagneId) }),
    prisma.envoi.count({ where: { campagneId, erreurEnvoi: { not: null } } }),
    prisma.envoi.count({ where: piegesWhere(campagneId) }),
    prisma.envoi.count({ where: ouvertsWhere(campagneId) }),
  ]);

  const tauxClic = calculerTauxClic(envoyes, pieges);
  const tauxOuverture = envoyes === 0 ? null : Math.round((emailsOuverts / envoyes) * 1000) / 10;
  return { campagne, envoyes, echecs, pieges, tauxClic, emailsOuverts, tauxOuverture };
}

// US31
async function clics(campagneId, entrepriseId, tri, ordre) {
  await campagneDeLEntreprise(campagneId, entrepriseId);

  const envois = await prisma.envoi.findMany({
    where: piegesWhere(campagneId),
    select: {
      dateClic: true,
      utilisateur: {
        select: { id: true, nom: true, prenom: true, departement: { select: { nom: true } } },
      },
    },
  });

  const lignes = envois.map((e) => ({
    utilisateurId: e.utilisateur.id,
    nom: `${e.utilisateur.prenom} ${e.utilisateur.nom}`,
    departement: e.utilisateur.departement?.nom ?? null,
    dateClic: (e.dateClic ?? new Date(0)).toISOString(),
  }));

  const sens = ordre === 'asc' ? 1 : -1;
  lignes.sort((a, b) => {
    if (tri === 'departement') {
      if (a.departement === null && b.departement !== null) return 1; // no department: always last
      if (b.departement === null && a.departement !== null) return -1;
      const cmp = (a.departement ?? '').localeCompare(b.departement ?? '', 'fr');
      return cmp !== 0 ? cmp * sens : a.dateClic.localeCompare(b.dateClic);
    }
    return a.dateClic.localeCompare(b.dateClic) * sens;
  });

  return lignes;
}

// US33 : départements classés du plus au moins vulnérable pour UNE campagne.
// Taux = piégés du département ÷ emails envoyés au département (mêmes définitions que US29/US30).
// Les employés supprimés (US18) restent comptés : leurs résultats passés font partie des statistiques.
async function departementsVulnerables(campagneId, entrepriseId) {
  await campagneDeLEntreprise(campagneId, entrepriseId);

  const [departements, envois] = await Promise.all([
    prisma.departement.findMany({ where: { entrepriseId }, select: { id: true, nom: true } }),
    prisma.envoi.findMany({
      where: envoyesWhere(campagneId),
      select: { clique: true, utilisateur: { select: { departementId: true } } },
    }),
  ]);

  // un seul passage : clé = id du département (null = employé sans département)
  const cumul = new Map();
  for (const e of envois) {
    const cle = e.utilisateur.departementId ?? null;
    const c = cumul.get(cle) ?? { envoyes: 0, pieges: 0 };
    c.envoyes += 1;
    if (e.clique) c.pieges += 1;
    cumul.set(cle, c);
  }

  const lignes = departements.map((d) => ({ departementId: d.id, nom: d.nom, ...(cumul.get(d.id) ?? { envoyes: 0, pieges: 0 }) }));
  if (cumul.has(null)) lignes.push({ departementId: null, nom: 'Sans département', ...cumul.get(null) });

  const avecTaux = lignes.map((l) => ({
    ...l,
    // critère 3 : aucun employé ciblé dans ce département -> null, affiché « S/O »
    tauxClic: l.envoyes === 0 ? null : Math.round((l.pieges / l.envoyes) * 1000) / 10,
  }));

  // critère 1 : taux décroissant ; les « S/O » en dernier ; à égalité, plus de piégés puis ordre alphabétique
  avecTaux.sort((a, b) => {
    if (a.tauxClic === null && b.tauxClic !== null) return 1;
    if (b.tauxClic === null && a.tauxClic !== null) return -1;
    if (a.tauxClic !== b.tauxClic) return (b.tauxClic ?? 0) - (a.tauxClic ?? 0);
    if (a.pieges !== b.pieges) return b.pieges - a.pieges;
    return a.nom.localeCompare(b.nom, 'fr');
  });

  // rang : deux départements au même taux partagent le même rang ; pas de rang pour « S/O »
  let rang = 0;
  let precedent = null;
  return avecTaux.map((l, i) => {
    if (l.tauxClic === null) return { ...l, rang: null };
    if (l.tauxClic !== precedent) { rang = i + 1; precedent = l.tauxClic; }
    return { ...l, rang };
  });
}

module.exports = { createCampaign, getCampaign, updateCampaign, deleteCampaign, programmerCampagne, annulerProgrammation, listCampaigns, apercuLancement, lancerCampagne, lancerCampagneProgrammee, statistiques, evolution, terminerCampagne, clics, departementsVulnerables };
