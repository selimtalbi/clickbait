const service = require('./journal.service');

exports.list = async (req, res) => {
  try {
    res.json(await service.lister(req.query.page));
  } catch (error) {
    console.error('LOGS ERROR:', error);
    res.status(500).json({ message: 'server error' });
  }
};