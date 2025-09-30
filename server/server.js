require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const morgan = require('morgan');

const app = express();
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

function requireMiddleware(p) {
  const m = require(p);
  return m && (m.default || m);
}

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mern_media';
mongoose.connect(MONGO_URI).then(()=>console.log('mongo connected'));
// to check on the server side error
app.get('/health', (_,res)=>res.json({ok:true}));

// routes
app.use('/api', requireMiddleware('./src/routes/media.routes.js'));
// for the 400's on brave extensions page i was getting
app.get('/.well-known/appspecific/com.chrome.devtools.json', (req, res) => {
  res.status(204).end();
});

// error handling :) at the end of all routes and middlewares...
app.use(require('./src/middlewares/error.js'));


const PORT = process.env.PORT || 4000;
app.listen(PORT, ()=>console.log(`api on :${PORT}`));
