const express = require('express');
const os = require('os');

const app = express();
const PORT = 5456;

app.get('/', (req, res) => {
  res.json({
    token: process.env.KPZ_KILO || '',
    hostname: os.hostname(),
    violet: false,
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server listening on port ${PORT}`);
});
