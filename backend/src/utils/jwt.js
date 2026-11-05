const jwt = require('jsonwebtoken');
function generate_token(payload){
    const secret = process.env.JWT_SECRET;
    console.log(process.env.JWT_SECRET);
    const token = jwt.sign(payload, secret, {
    expiresIn: '15m'
    });
    return token;
}
module.exports = {
    generate_token
};