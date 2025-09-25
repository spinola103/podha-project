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
    const mongoUri = process.env.MONGO_URI;
    let safeUri = 'NOT SET';
    if (mongoUri) {
      // this regex replaces username:password@ with REDACTED@
      safeUri = mongoUri.replace(/\/\/(.*?):(.*?)@/, '//REDACTED@');
    }

    console.log('✅ Server: MongoDB connected. Current MONGO_URI =', safeUri);

    app.listen(PORT, () =>
      console.log(`🚀 Server running on port ${PORT}`)
    );
  })
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err);
    process.exit(1);
  });
