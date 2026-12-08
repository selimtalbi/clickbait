-- DropForeignKey
ALTER TABLE "envois" DROP CONSTRAINT "envois_utilisateurId_fkey";

-- AddForeignKey
ALTER TABLE "envois" ADD CONSTRAINT "envois_utilisateurId_fkey" FOREIGN KEY ("utilisateurId") REFERENCES "utilisateurs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
