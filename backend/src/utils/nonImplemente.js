// Placeholder handler for routes that are planned but not built yet.
// Usage: router.post('/', nonImplemente('US22'))
module.exports = (us) => (req, res) =>
  res.status(501).json({ message: `Non implémenté (${us})` });
