require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./db')
const jwt = require('./utils/jwt')

const app = express();
app.use(cors({ origin: 'http://localhost:4200' }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.post('/api/auth/login',async (req, res) => {
    try {
        const result = await db.query('SELECT id,email,role FROM utilisateur WHERE EMAIL=$1 AND MOT_DE_PASSE=$2',[req.body.email,req.body.password]);
        if (result.rowCount == 1) {
            const user = result.rows[0];
            const jwt_token = jwt.generate_token(user)
            res.status(200).json({role : user.role,token: jwt_token});
        }else{
            res.status(401).json({msg : 'Credentials not found'});
        }
    } catch (error) {
        console.error('LOGIN ERROR:', error);
        res.status(500).json({msg : error});
    }
});

app.listen(3000, () => console.log('Backend running on port 3000'));