const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();
const hash = (mdp) => bcrypt.hash(mdp, 10);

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
  const titre = 'Reconnaître un email de phishing';
  if (await prisma.cours.findFirst({ where: { titre } })) return;

  await prisma.cours.create({
    data: {
      titre,
      duree: 10,
      description: 'Apprenez à repérer les indices d\'un email frauduleux.',
      sections: {
        create: [
          { ordre: 1, titre: 'Qu\'est-ce que le phishing ?', contenu: 'Le phishing est une attaque qui se fait passer pour une source de confiance afin de voler des informations.' },
          { ordre: 2, titre: 'Les indices à vérifier', contenu: 'Vérifiez l\'adresse de l\'expéditeur, survolez les liens avant de cliquer, méfiez-vous de l\'urgence et des fautes.' },
          { ordre: 3, titre: 'Les bons réflexes', contenu: 'Ne cliquez pas, ne donnez jamais votre mot de passe, signalez l\'email à votre responsable sécurité.' },
        ],
      },
      quiz: {
        create: {
          titre: 'Quiz : reconnaître le phishing',
          questions: {
            create: [
              { enonce: 'Quel est le premier réflexe face à un email suspect ?', options: ['Cliquer pour vérifier', 'Ne pas cliquer et le signaler', 'Répondre à l\'expéditeur', 'Le transférer à tous'], bonneReponse: 1 },
              { enonce: 'Que faut-il vérifier avant de cliquer sur un lien ?', options: ['La couleur du bouton', 'Le nombre de destinataires', 'L\'adresse réelle vers laquelle il pointe', 'La taille de l\'email'], bonneReponse: 2 },
              { enonce: 'Quel élément est un signal d\'alerte classique ?', options: ['Un ton urgent et menaçant', 'Un logo net', 'Une signature', 'Une date récente'], bonneReponse: 0 },
              { enonce: 'Votre service informatique vous demande votre mot de passe par email. Que faites-vous ?', options: ['Je l\'envoie', 'Je l\'envoie à moitié', 'Je refuse et je signale', 'J\'attends un rappel'], bonneReponse: 2 },
              { enonce: 'Pourquoi une adresse d\'expéditeur est-elle utile à vérifier ?', options: ['Elle peut imiter un domaine connu', 'Elle indique la taille du message', 'Elle chiffre le message', 'Elle prouve que le lien est sûr'], bonneReponse: 0 },
            ],
          },
        },
      },
    },
  });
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
