// requireRole('MANAGER') or requireRole('MANAGER', 'ADMIN'). Must come AFTER auth.
module.exports = (...rolesAutorises) => (req, res, next) => {
  if (!rolesAutorises.includes(req.user.role)) {
    return res.status(403).json({ message: 'Accès interdit' });
  }
  next();
};
