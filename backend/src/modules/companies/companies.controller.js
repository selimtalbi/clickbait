const service = require('./companies.service');
const { journaliser } = require('../../utils/journal');

function parseId(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ message: "Identifiant d'entreprise invalide." });
    return null;
  }
  return id;
}

exports.create = async (req, res) => {
  try {
    const resultat = await service.createCompany({
      nom: req.body?.nom,
      secteur: req.body?.secteur,
      emailManager: req.body?.emailManager,
      prenomManager: req.body?.prenomManager,
      nomManager: req.body?.nomManager,
    });
    await journaliser(req.user.id, 'ENTREPRISE_CREEE');
    return res.status(201).json(resultat);
  } catch (err) {
    if (err instanceof service.ValidationError) {
      return res.status(err.status).json({ message: err.message });
    }
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
};

exports.list = async (req, res) => {
  try {
    const page = Number(req.query.page ?? '1');
    if (!Number.isInteger(page) || page < 1) {
      return res.status(400).json({ message: 'Le numéro de page est invalide.' });
    }

    const result = await service.listCompanies({ page });
    return res.status(200).json(result);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
};

exports.get = async (req, res) => {
  try {
    const id = parseId(req, res);
    if (id === null) return;
    return res.status(200).json(await service.getCompany(id));
  } catch (err) {
    if (err instanceof service.ValidationError) return res.status(err.status).json({ message: err.message });
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
};

exports.update = async (req, res) => {
  try {
    const id = parseId(req, res);
    if (id === null) return;
    const entreprise = await service.updateCompany(id, {
      nom: req.body?.nom,
      secteur: req.body?.secteur,
    });
    await journaliser(req.user.id, 'ENTREPRISE_MODIFIEE');
    return res.status(200).json(entreprise);
  } catch (err) {
    if (err instanceof service.ValidationError) return res.status(err.status).json({ message: err.message });
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
};
exports.changeStatus = async (req, res) => {
  try {
    const id = parseId(req, res);
    if (id === null) return;
    const entreprise = await service.setCompanyStatus(id, req.body?.statut);
    await journaliser(
      req.user.id,
      entreprise.statut === 'SUSPENDUE' ? 'ENTREPRISE_SUSPENDUE' : 'ENTREPRISE_REACTIVEE'
    );
    return res.status(200).json(entreprise);
  } catch (err) {
    if (err instanceof service.ValidationError) return res.status(err.status).json({ message: err.message });
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
};
exports.delete = async (req, res) => {
  try {
    const id = parseId(req, res);
    if (id === null) return;

    const entreprise = await service.deleteCompany(
      id,
      req.body?.confirmationNom
    );

    // Preserve the administrator's audit history
    await journaliser(req.user.id, 'ENTREPRISE_SUPPRIMEE');

    return res.status(200).json({
      message: 'Entreprise supprimée définitivement.',
      entrepriseId: entreprise.id,
    });

  } catch (err) {
    if (err instanceof service.ValidationError) {
      return res.status(err.status).json({
        message: err.message,
      });
    }

    console.error(err);

    return res.status(500).json({
      message: 'Erreur serveur lors de la suppression.',
    });
  }
};