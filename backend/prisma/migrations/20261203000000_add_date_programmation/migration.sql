-- US28: date prévue distincte de la date réelle de lancement.
-- Nullable pour garder valides les campagnes déjà existantes.
ALTER TABLE "campagnes" ADD COLUMN "dateProgrammation" TIMESTAMP(3);
