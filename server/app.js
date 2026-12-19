const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors());          // allow the React app to call this API
app.use(express.json());  // parse JSON request bodies

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

module.exports = app;