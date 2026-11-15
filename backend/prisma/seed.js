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
    expediteur: 'Support IT <support-it@entreprise-securite.com>',
    objet: 'Action requise : mettez à jour votre mot de passe',
    corps: 'Bonjour {prenom},\n\nDans le cadre de la mise en conformité annuelle, votre mot de passe expire aujourd\'hui. Mettez-le à jour avant 18h : {lien}\n\nService Informatique',
  },
  {
    nom: 'Faux colis',
    expediteur: 'Livraison Express <suivi@livraison-express-info.com>',
    objet: 'Votre colis est en attente de livraison',
    corps: 'Bonjour {prenom},\n\nVotre colis n\'a pas pu être livré. Confirmez votre adresse sous 24h : {lien}\n\nService Livraison',
  },
  {
    nom: 'Faux RH',
    expediteur: 'Ressources Humaines <rh@entreprise-rh-portail.com>',
    objet: 'Nouvelle politique de télétravail : confirmation requise',
    corps: 'Bonjour {prenom},\n\nMerci de consulter et confirmer la nouvelle politique de télétravail : {lien}\n\nL\'équipe RH',
  },
];

async function seedModeles() {
  for (const m of modeles) {
    const existe = await prisma.modeleEmail.findFirst({ where: { nom: m.nom } });
    if (!existe) await prisma.modeleEmail.create({ data: m });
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

async function main() {
  await seedAdmin();
  await seedModeles();
  await seedCours();
  if (process.env.SEED_DEMO === 'true') await seedDemo();
  console.log('Seed done' + (process.env.SEED_DEMO === 'true' ? ' (with demo data)' : ''));
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
