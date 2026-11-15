-- AlterTable
ALTER TABLE "tentatives_quiz" ADD COLUMN     "reponses" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
ADD COLUMN     "total" INTEGER NOT NULL DEFAULT 0;
