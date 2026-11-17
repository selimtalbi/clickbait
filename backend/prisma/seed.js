const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();
const hash = (mdp) => bcrypt.hash(mdp, 10);

// my modif 'jasser'
const formations = require('./formations-data'); // copy formations-data.js next to seed.js
// ---------- Base data: always seeded ----------

async function seedAdmin() {
  await prisma.utilisateur.upsert({
    where: { email: 'admin@clickbait.tn' },
    update: {},
    create: {
      email: 'admin@clickbait.tn', nom: 'ClickBait', prenom: 'Admin',
      role: 'ADMIN', mdpTemporaire: false, motDePasse: await hash('Admin123'),
    },
  });
}

const modeles = [
  {
    nom: 'Faux support IT',
    expediteur: 'Centre de sécurité Microsoft 365 <securite@micros0ft-acces.example>',
    objet: 'URGENT : votre accès Microsoft 365 sera suspendu aujourd’hui',
    corps: 'Bonjour {prenom},\n\nNotre contrôle de sécurité a détecté que votre session Microsoft 365 n\'a pas été revalidée. Sans action avant 17h30, l\'accès à Outlook, Teams et OneDrive sera temporairement suspendu afin de protéger votre compte.\n\nCette vérification est obligatoire pour tous les collaborateurs et ne prend que quelques secondes.\n\n{lien:Conserver mon accès Microsoft 365}\n\nMerci de ne pas transférer ce message : le délai de mise en conformité expire aujourd\'hui.\n\nCentre de sécurité Microsoft 365',
  },
  {
    // Le nom précédent permet de remplacer « Faux colis » dans les bases déjà seedées.
    ancienNom: 'Faux colis',
    nom: 'Fausse facture fournisseur',
    expediteur: 'Comptabilité fournisseurs <factures@cornpta-entreprise.example>',
    objet: 'Action requise avant 16h : facture fournisseur en attente',
    corps: 'Bonjour {prenom},\n\nUne facture fournisseur a été déposée dans le portail de comptabilité avec votre nom comme validateur. Le règlement est bloqué jusqu\'à votre confirmation.\n\nMerci de vérifier le montant et de valider la demande avant 16h aujourd\'hui ; passé ce délai, le fournisseur sera automatiquement relancé et le dossier signalé comme en retard.\n\n{lien:Ouvrir la facture et valider}\n\nCordialement,\nPôle Comptabilité fournisseurs',
  },
  {
    nom: 'Faux RH',
    expediteur: 'Portail Ressources Humaines <notifications@rh-entreprlse.example>',
    objet: 'Confirmation obligatoire : votre éligibilité au télétravail',
    corps: 'Bonjour {prenom},\n\nLes conditions de télétravail ont été mises à jour pour le prochain trimestre. Votre dossier apparaît comme incomplet et doit être confirmé avant demain 10h pour éviter une suspension temporaire de vos jours à distance.\n\nCette action concerne l\'ensemble des salariés éligibles et doit être réalisée personnellement.\n\n{lien:Consulter et confirmer mon dossier}\n\nL\'équipe Ressources Humaines',
  },
];

async function seedModeles() {
  for (const m of modeles) {
    const { ancienNom, ...donnees } = m;
    const noms = ancienNom ? [donnees.nom, ancienNom] : [donnees.nom];
    const existe = await prisma.modeleEmail.findFirst({ where: { nom: { in: noms } } });
    if (existe) {
      await prisma.modeleEmail.update({ where: { id: existe.id }, data: donnees });
    } else {
      await prisma.modeleEmail.create({ data: donnees });
    }
  }
}

async function seedCours() {
  for (const f of formations) {
    // Idempotent: skip a course that already exists with the same title
    if (await prisma.cours.findFirst({ where: { titre: f.titre } })) continue;

    await prisma.cours.create({
      data: {
        titre: f.titre,
        duree: f.dureeMinutes,
        description: f.description,
        sections: {
          create: f.sections.map((s, i) => ({
            ordre: i + 1,
            titre: s.titre,
            contenu: s.contenu,
          })),
        },
        quiz: {
          create: {
            titre: `Quiz : ${f.titre}`,
            questions: {
              create: f.quiz.map((q) => ({
                enonce: q.enonce,
                options: q.options,
                bonneReponse: q.bonneReponse,
              })),
            },
          },
        },
      },
    });
  }
}

// ---------- Demo data: only with SEED_DEMO=true ----------

async function seedDemo() {
  const entreprise = await prisma.entreprise.upsert({
    where: { nom: 'Acme Corp' },
    update: {},
    create: { nom: 'Acme Corp', secteur: 'Technologie' },
  });

  const [rh, finance] = await Promise.all(
    ['RH', 'Finance'].map((nom) =>
      prisma.departement.upsert({
        where: { entrepriseId_nom: { entrepriseId: entreprise.id, nom } },
        update: {},
        create: { entrepriseId: entreprise.id, nom },
      })
    )
  );

  const personnes = [
    { email: 'manager@acme.tn', prenom: 'Sarah', nom: 'Ben Ali', role: 'MANAGER', mdp: 'Manager123', departementId: null },
    { email: 'karim@acme.tn', prenom: 'Karim', nom: 'Mansour', role: 'EMPLOYE', mdp: 'Employe123', departementId: rh.id },
    { email: 'lina@acme.tn', prenom: 'Lina', nom: 'Trabelsi', role: 'EMPLOYE', mdp: 'Employe123', departementId: rh.id },
    { email: 'omar@acme.tn', prenom: 'Omar', nom: 'Gharbi', role: 'EMPLOYE', mdp: 'Employe123', departementId: finance.id },
  ];

  for (const p of personnes) {
    await prisma.utilisateur.upsert({
      where: { email: p.email },
      update: {},
      create: {
        email: p.email, prenom: p.prenom, nom: p.nom, role: p.role,
        motDePasse: await hash(p.mdp), mdpTemporaire: false,
        entrepriseId: entreprise.id, departementId: p.departementId,
      },
    });
  }
}
async function seedResultatsDemo() {
  const crypto = require('crypto');

  const entreprise = await prisma.entreprise.findUnique({ where: { nom: 'Acme Corp' } });
  const modele = await prisma.modeleEmail.findFirst({ where: { nom: 'Faux support IT' } });
  if (!entreprise || !modele) return; // demo company or templates not seeded

  // Departments (RH and Finance already exist: upsert returns them unchanged)
  const dept = {};
  for (const nom of ['RH', 'Finance', 'IT', 'Marketing']) {
    dept[nom] = await prisma.departement.upsert({
      where: { entrepriseId_nom: { entrepriseId: entreprise.id, nom } },
      update: {},
      create: { entrepriseId: entreprise.id, nom },
    });
  }

  // More employees so the results screen has something to show (10 employees in total with the 3 existing ones)
  const extras = [
    { email: 'mehdi@acme.tn', prenom: 'Mehdi', nom: 'Jlassi', dep: 'IT' },
    { email: 'ines@acme.tn', prenom: 'Ines', nom: 'Hammami', dep: 'IT' },
    { email: 'yassine@acme.tn', prenom: 'Yassine', nom: 'Sassi', dep: 'Marketing' },
    { email: 'amal@acme.tn', prenom: 'Amal', nom: 'Bouzid', dep: 'Marketing' },
    { email: 'nour@acme.tn', prenom: 'Nour', nom: 'Ayari', dep: 'Finance' },
    { email: 'walid@acme.tn', prenom: 'Walid', nom: 'Chaabane', dep: 'RH' },
    { email: 'rim@acme.tn', prenom: 'Rim', nom: 'Sassi', dep: 'Finance' },
  ];
  for (const p of extras) {
    await prisma.utilisateur.upsert({
      where: { email: p.email },
      update: {},
      create: {
        email: p.email, prenom: p.prenom, nom: p.nom, role: 'EMPLOYE',
        motDePasse: await hash('Employe123'), mdpTemporaire: false,
        entrepriseId: entreprise.id, departementId: dept[p.dep].id,
      },
    });
  }

  // One finished campaign (find-or-create)
  const nomCampagne = 'Simulation démo - Faux support IT';
  let campagne = await prisma.campagne.findFirst({ where: { entrepriseId: entreprise.id, nom: nomCampagne } });
  if (!campagne) {
    campagne = await prisma.campagne.create({
      data: {
        entrepriseId: entreprise.id,
        modeleEmailId: modele.id,
        nom: nomCampagne,
        statut: 'TERMINEE',
        dateLancement: new Date(Date.now() - 24 * 60 * 60 * 1000),
      },
    });
  }

  // One Envoi per employee: mixed results (2 failures, 8 sent, 4 clicked, 6 opened)
  const employes = await prisma.utilisateur.findMany({
    where: { entrepriseId: entreprise.id, role: 'EMPLOYE', actif: true },
    orderBy: { id: 'asc' },
  });
  const base = (campagne.dateLancement ?? new Date()).getTime();

  for (const [i, e] of employes.entries()) {
    const echec = i % 5 === 4;               // every 5th email fails
    const clique = !echec && i % 2 === 0;    // about half of the delivered emails are clicked
    await prisma.envoi.upsert({
      where: { campagneId_utilisateurId: { campagneId: campagne.id, utilisateurId: e.id } },
      update: {},
      create: {
        campagneId: campagne.id,
        utilisateurId: e.id,
        lienUnique: crypto.randomBytes(24).toString('hex'),
        dateEnvoi: echec ? null : new Date(base + i * 1000),
        erreurEnvoi: echec ? 'SMTP 550 : boîte aux lettres indisponible' : null,
        ouvert: !echec && i % 3 !== 1,
        clique,
        dateClic: clique ? new Date(base + (i + 1) * 15 * 60 * 1000) : null,
      },
    });
  }
}
async function main() {
  await seedAdmin();
  await seedModeles();
  await seedCours();
  if (process.env.SEED_DEMO === 'true') await seedDemo();
  if (process.env.SEED_DEMO === 'true') await seedResultatsDemo();
  console.log('Seed done' + (process.env.SEED_DEMO === 'true' ? ' (with demo data)' : ''));
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
