// server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/database'); // DB connection function

const app = express();
app.use(cors());
app.use(express.json());

// routes
const nfcRouter = require('./routes/nfc');
app.use('/api/nfc', nfcRouter);

// health check
app.get('/api/health', (req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 5000;

// connect to MongoDB first, then start server
connectDB()
  .then(() => {
    console.log(
      '✅ Server: MongoDB connected. Current MONGO_URI =',
      process.env.MONGO_URI
        ? process.env.MONGO_URI.replace(/(\/\/).*?:.*?@/, '//$1REDACTED@')
        : 'NOT SET'
    );

    app.listen(PORT, () =>
      console.log(`🚀 Server running on port ${PORT}`)
    );
  })
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err);
    process.exit(1);
  });
