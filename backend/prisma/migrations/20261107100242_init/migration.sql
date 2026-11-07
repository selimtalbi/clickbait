-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'MANAGER', 'EMPLOYE');

-- CreateEnum
CREATE TYPE "StatutEntreprise" AS ENUM ('ACTIVE', 'SUSPENDUE');

-- CreateEnum
CREATE TYPE "StatutCampagne" AS ENUM ('BROUILLON', 'PROGRAMMEE', 'EN_COURS', 'TERMINEE');

-- CreateTable
CREATE TABLE "entreprises" (
    "id" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "secteur" TEXT,
    "statut" "StatutEntreprise" NOT NULL DEFAULT 'ACTIVE',
    "dateCreation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "entreprises_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "departements" (
    "id" SERIAL NOT NULL,
    "entrepriseId" INTEGER NOT NULL,
    "nom" TEXT NOT NULL,

    CONSTRAINT "departements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "utilisateurs" (
    "id" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "prenom" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "motDePasse" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "mdpTemporaire" BOOLEAN NOT NULL DEFAULT true,
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "entrepriseId" INTEGER,
    "departementId" INTEGER,

    CONSTRAINT "utilisateurs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "modeles_email" (
    "id" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "objet" TEXT NOT NULL,
    "expediteur" TEXT NOT NULL,
    "corps" TEXT NOT NULL,

    CONSTRAINT "modeles_email_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "campagnes" (
    "id" SERIAL NOT NULL,
    "entrepriseId" INTEGER NOT NULL,
    "modeleEmailId" INTEGER NOT NULL,
    "nom" TEXT NOT NULL,
    "statut" "StatutCampagne" NOT NULL DEFAULT 'BROUILLON',
    "dateLancement" TIMESTAMP(3),

    CONSTRAINT "campagnes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "envois" (
    "id" SERIAL NOT NULL,
    "campagneId" INTEGER NOT NULL,
    "utilisateurId" INTEGER NOT NULL,
    "lienUnique" TEXT NOT NULL,
    "dateEnvoi" TIMESTAMP(3),
    "erreurEnvoi" TEXT,
    "ouvert" BOOLEAN NOT NULL DEFAULT false,
    "clique" BOOLEAN NOT NULL DEFAULT false,
    "dateClic" TIMESTAMP(3),

    CONSTRAINT "envois_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cours" (
    "id" SERIAL NOT NULL,
    "titre" TEXT NOT NULL,
    "duree" INTEGER NOT NULL,
    "description" TEXT NOT NULL,

    CONSTRAINT "cours_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sections" (
    "id" SERIAL NOT NULL,
    "coursId" INTEGER NOT NULL,
    "titre" TEXT NOT NULL,
    "contenu" TEXT NOT NULL,
    "ordre" INTEGER NOT NULL,

    CONSTRAINT "sections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quiz" (
    "id" SERIAL NOT NULL,
    "coursId" INTEGER NOT NULL,
    "titre" TEXT NOT NULL,

    CONSTRAINT "quiz_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "questions" (
    "id" SERIAL NOT NULL,
    "quizId" INTEGER NOT NULL,
    "enonce" TEXT NOT NULL,
    "options" TEXT[],
    "bonneReponse" INTEGER NOT NULL,

    CONSTRAINT "questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tentatives_quiz" (
    "id" SERIAL NOT NULL,
    "utilisateurId" INTEGER NOT NULL,
    "quizId" INTEGER NOT NULL,
    "score" INTEGER NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tentatives_quiz_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "logs" (
    "id" SERIAL NOT NULL,
    "utilisateurId" INTEGER,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "action" TEXT NOT NULL,

    CONSTRAINT "logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "entreprises_nom_key" ON "entreprises"("nom");

-- CreateIndex
CREATE UNIQUE INDEX "departements_entrepriseId_nom_key" ON "departements"("entrepriseId", "nom");

-- CreateIndex
CREATE UNIQUE INDEX "utilisateurs_email_key" ON "utilisateurs"("email");

-- CreateIndex
CREATE UNIQUE INDEX "envois_lienUnique_key" ON "envois"("lienUnique");

-- CreateIndex
CREATE UNIQUE INDEX "envois_campagneId_utilisateurId_key" ON "envois"("campagneId", "utilisateurId");

-- CreateIndex
CREATE UNIQUE INDEX "sections_coursId_ordre_key" ON "sections"("coursId", "ordre");

-- CreateIndex
CREATE UNIQUE INDEX "quiz_coursId_key" ON "quiz"("coursId");

-- CreateIndex
CREATE INDEX "logs_date_idx" ON "logs"("date");

-- AddForeignKey
ALTER TABLE "departements" ADD CONSTRAINT "departements_entrepriseId_fkey" FOREIGN KEY ("entrepriseId") REFERENCES "entreprises"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "utilisateurs" ADD CONSTRAINT "utilisateurs_entrepriseId_fkey" FOREIGN KEY ("entrepriseId") REFERENCES "entreprises"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "utilisateurs" ADD CONSTRAINT "utilisateurs_departementId_fkey" FOREIGN KEY ("departementId") REFERENCES "departements"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campagnes" ADD CONSTRAINT "campagnes_entrepriseId_fkey" FOREIGN KEY ("entrepriseId") REFERENCES "entreprises"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campagnes" ADD CONSTRAINT "campagnes_modeleEmailId_fkey" FOREIGN KEY ("modeleEmailId") REFERENCES "modeles_email"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "envois" ADD CONSTRAINT "envois_campagneId_fkey" FOREIGN KEY ("campagneId") REFERENCES "campagnes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "envois" ADD CONSTRAINT "envois_utilisateurId_fkey" FOREIGN KEY ("utilisateurId") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sections" ADD CONSTRAINT "sections_coursId_fkey" FOREIGN KEY ("coursId") REFERENCES "cours"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz" ADD CONSTRAINT "quiz_coursId_fkey" FOREIGN KEY ("coursId") REFERENCES "cours"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "questions" ADD CONSTRAINT "questions_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "quiz"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tentatives_quiz" ADD CONSTRAINT "tentatives_quiz_utilisateurId_fkey" FOREIGN KEY ("utilisateurId") REFERENCES "utilisateurs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tentatives_quiz" ADD CONSTRAINT "tentatives_quiz_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "quiz"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "logs" ADD CONSTRAINT "logs_utilisateurId_fkey" FOREIGN KEY ("utilisateurId") REFERENCES "utilisateurs"("id") ON DELETE SET NULL ON UPDATE CASCADE;
