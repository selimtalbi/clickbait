const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const hashMdp = (mdp) => bcrypt.hash(mdp, 10);
const comparerMdp = (mdp, hash) => bcrypt.compare(mdp, hash);

// Temporary password shown ONCE at account creation (US04, US09, US15).
// Always contains an uppercase letter and a digit, so it respects the US02 rules.
const genererMdpTemporaire = () => crypto.randomBytes(6).toString('base64url') + 'A7';

module.exports = { hashMdp, comparerMdp, genererMdpTemporaire };
