-- CreateTable
CREATE TABLE "progressions_section" (
    "utilisateurId" INTEGER NOT NULL,
    "sectionId" INTEGER NOT NULL,
    "dateTerminee" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "progressions_section_pkey" PRIMARY KEY ("utilisateurId","sectionId")
);

-- CreateIndex
CREATE INDEX "progressions_section_sectionId_idx" ON "progressions_section"("sectionId");

-- AddForeignKey
ALTER TABLE "progressions_section" ADD CONSTRAINT "progressions_section_utilisateurId_fkey" FOREIGN KEY ("utilisateurId") REFERENCES "utilisateurs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "progressions_section" ADD CONSTRAINT "progressions_section_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "sections"("id") ON DELETE CASCADE ON UPDATE CASCADE;
