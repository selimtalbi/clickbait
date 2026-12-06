const PDFDocument = require('pdfkit');
const path = require('path');
const { PassThrough } = require('stream');
const { journaliser } = require('../../utils/journal');
const service = require('./rapports.service');

const statuts = { BROUILLON: 'Brouillon', PROGRAMMEE: 'Programmée', EN_COURS: 'En cours', TERMINEE: 'Terminée' };
const dateTunis = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Africa/Tunis', day: 'numeric', month: 'long', year: 'numeric' });
const dateCourte = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Tunis', year: 'numeric', month: '2-digit', day: '2-digit' });
const formatPourcent = (value) => value === null ? 'S/O' : `${value.toFixed(1)} %`;

function slugify(name) {
  const slug = String(name).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
  return slug || 'entreprise';
}

function safeText(value) {
  // PDFKit's standard fonts cannot render arbitrary Unicode. Preserve Latin accents with bundled TTF;
  // replace unsupported glyphs by '?' so malformed names never break PDF generation.
  return String(value ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ' ');
}

function genererPdf(data, numeroPages = null) {
  return new Promise((resolve, reject) => {
  const doc = new PDFDocument({ size: 'A4', margins: { top: 42, bottom: 48, left: 42, right: 42 }, bufferPages: true, info: { Title: 'Rapport ClickBait', Author: 'ClickBait' } });
  const regular = path.join(__dirname, '../../../assets/fonts/DejaVuSans.ttf');
  const bold = path.join(__dirname, '../../../assets/fonts/DejaVuSans-Bold.ttf');
  doc.registerFont('ClickBait', regular).registerFont('ClickBait-Bold', bold);
  const chunks = [];
  doc.on('data', (chunk) => chunks.push(chunk));
  doc.on('error', reject);
  doc.on('end', () => resolve(Buffer.concat(chunks)));
  const left = 42;
  const width = doc.page.width - 84;
  const drawTitle = (text, size = 18) => doc.font('ClickBait-Bold').fontSize(size).fillColor('#003441').text(safeText(text), { width, lineGap: 2 });
  const drawBody = (text, options = {}) => doc.font('ClickBait').fontSize(10).fillColor('#202b2e').text(safeText(text), { width, lineGap: 2, ...options });
  const date = new Date();

  drawTitle('Rapport des campagnes ClickBait', 20);
  doc.moveDown(0.5);
  drawTitle(data.entreprise.nom, 16);
  drawBody(`Généré le ${dateTunis.format(date)} (heure de Tunis)`);
  doc.moveDown();
  drawTitle('Indicateurs clés', 14);
  const k = data.indicateurs;
  [
    `Employés actifs : ${k.employesActifs}`,
    `Campagnes : ${k.nombreCampagnes} (brouillons ${k.campagnesParStatut.BROUILLON ?? 0}, programmées ${k.campagnesParStatut.PROGRAMMEE ?? 0}, en cours ${k.campagnesParStatut.EN_COURS ?? 0}, terminées ${k.campagnesParStatut.TERMINEE ?? 0})`,
    `Emails envoyés : ${k.envoyes}`,
    `Employés piégés : ${k.pieges}`,
    `Taux de clic global : ${formatPourcent(k.tauxClic)}`,
    `Réussite aux quiz (seuil 70 %) : ${k.tentativesQuiz === 0 ? 'S/O' : `${k.quizReussis}/${k.tentativesQuiz} (${formatPourcent(k.tauxReussiteQuiz)})`}`,
  ].forEach((line) => drawBody(line));
  drawBody('Le taux de clic global est calculé comme le total des clics employés divisé par le total des emails envoyés.');
  drawBody('Taux de complétion des formations indisponible : la fonctionnalité correspondante n’est pas présente dans cette version.');
  doc.moveDown();
  drawTitle('Campagnes', 14);
  if (data.tronque) drawBody('Plus de 200 campagnes : seules les 200 plus récentes sont incluses.');
  if (data.campagnes.length === 0) drawBody('Aucune campagne pour le moment.');

  const cols = [
    ['Campagne', 105], ['Statut', 55], ['Lancement', 55], ['Modèle', 60], ['Ciblés', 34], ['Envoyés', 38], ['Piégés', 34], ['Clic', 38], ['Ouverts', 40],
  ];
  const tableWidth = cols.reduce((sum, c) => sum + c[1], 0);
  const x = left;
  const drawHeader = () => {
    if (doc.y + 28 > doc.page.height - 50) doc.addPage();
    const rowY = doc.y;
    doc.rect(x, rowY, tableWidth, 25).fill('#003441');
    let cx = x;
    cols.forEach(([label, w]) => { doc.font('ClickBait-Bold').fontSize(8).fillColor('#ffffff').text(label, cx + 3, rowY + 7, { width: w - 6, height: 18 }); cx += w; });
    doc.y = rowY + 29;
  };
  drawHeader();
  for (const c of data.campagnes) {
    const cells = [safeText(c.nom), statuts[c.statut] ?? c.statut, c.dateLancement ? dateTunis.format(c.dateLancement) : '—', safeText(c.modele), String(c.cibles), String(c.envoyes), String(c.pieges), formatPourcent(c.tauxClic), formatPourcent(c.tauxOuverture)];
    const heights = cells.map((value, i) => doc.font('ClickBait').fontSize(8).heightOfString(value, { width: cols[i][1] - 6, lineGap: 1 }));
    const rowHeight = Math.max(24, ...heights) + 8;
    if (doc.y + rowHeight > doc.page.height - 52) { doc.addPage(); drawHeader(); }
    const y = doc.y;
    if (c.id % 2 === 0) doc.rect(x, y, tableWidth, rowHeight).fill('#eff5f5');
    let cx = x;
    cells.forEach((value, i) => { doc.font('ClickBait').fontSize(8).fillColor('#202b2e').text(safeText(value), cx + 3, y + 4, { width: cols[i][1] - 6, lineGap: 1 }); cx += cols[i][1]; });
    doc.y = y + rowHeight;
  }

  const { start } = doc.bufferedPageRange();
  const totalPages = doc._root.data.Pages.Count;
  for (let i = 0; i < totalPages; i++) {
    doc.switchToPage(start + i);
    ajouterPied(doc, left, width, i + 1, totalPages);
  }
  doc.end();
  });
}

function ajouterPied(doc, left, width, page, total) {
  const y = doc.page.height - 34;
  doc.font('ClickBait').fontSize(8).fillColor('#52666b')
    .text('Confidentiel — réservé à la direction et aux responsables autorisés', left, y, { width: width / 2, lineBreak: false })
    .text(`Page ${page} / ${total}`, left + width / 2, y, { width: width / 2, align: 'right', lineBreak: false });
}

exports.pdf = async (req, res) => {
  try {
    const entrepriseId = req.user?.entrepriseId;
    if (!entrepriseId) return res.status(403).json({ message: 'Aucune entreprise associée à ce compte.' });
    const data = await service.donneesRapport(entrepriseId);
    const file = `rapport-clickbait-${slugify(data.entreprise.nom)}-${dateCourte.format(new Date())}.pdf`;
    await journaliser(req.user.id, 'RAPPORT_PDF_GENERE');
    const pdf = await genererPdf(data);
    res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${file}"`, 'Cache-Control': 'no-store' });
    res.status(200).send(pdf);
  } catch (err) {
    console.error('Rapport PDF : génération impossible', err);
    if (!res.headersSent) res.status(500).json({ message: 'Impossible de générer le rapport.' });
    else res.destroy(err);
  }
};

exports.slugify = slugify;
exports.safeText = safeText;
