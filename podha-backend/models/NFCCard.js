// models/NFCCard.js
const mongoose = require('mongoose');

const nfcCardSchema = new mongoose.Schema({
  tagId: { type: String, required: true, unique: true },
  ownerName: { type: String },
  cardData: {
    name: { type: String, required: true },
    title: { type: String },
    company: { type: String },
    bio: { type: String },
    phone: { type: String },
    email: { type: String, required: true },
    website: { type: String },
    linkedin: { type: String },
    telegram: { type: String },
    profileImage: { type: String }
  },
  isActive: { type: Boolean, default: false },
  writeCount: { type: Number, default: 0 },
  lastWritten: { type: Date },
}, { timestamps: true });

module.exports = mongoose.model('NFCCard', nfcCardSchema);
