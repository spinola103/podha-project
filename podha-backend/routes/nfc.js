// routes/nfc.js
const express = require('express');
const router = express.Router();
const NFCCard = require('../models/NFCCard');
const webNfcService = require('../services/webNfcService');
let nfcPcscService;

// 1) Prepare NFC write (frontend will call this and then write via Web NFC)
router.post('/prepare-nfc-write', async (req, res) => {
  try {
    const { cardData, tagId } = req.body;
    if (!cardData || !cardData.name || !cardData.email) {
      return res.status(400).json({ success:false, message:'cardData with name+email required' });
    }

    const resolvedTag = tagId || `podha_${Date.now()}`;

    // create DB record (inactive until confirmed)
    const nfcCard = new NFCCard({
      tagId: resolvedTag,
      ownerName: cardData.name,
      cardData: cardData,
      isActive: false
    });
    await nfcCard.save();

    // create ndef payload for frontend
    const nfcData = webNfcService.prepareWriteData({
      tagId: resolvedTag,
      cardData
    });

    res.json({
      success: true,
      message: 'Prepared NFC data. Use frontend Web NFC to write or call server write if available.',
      nfcData,
      cardId: nfcCard._id,
      tagId: nfcCard.tagId
    });
  } catch (err) {
    console.error('prepare-nfc-write err', err);
    res.status(500).json({ success:false, message:'Error preparing NFC write', error: err.message });
  }
});

// 2) Confirm NFC write (frontend should call this AFTER it successfully writes to the tag)
router.post('/confirm-nfc-write', async (req, res) => {
  try {
    const { tagId, cardId } = req.body;
    if (!tagId || !cardId) return res.status(400).json({ success:false, message:'tagId and cardId required' });

    const updated = await NFCCard.findOneAndUpdate(
      { _id: cardId, tagId },
      { isActive: true, lastWritten: new Date(), $inc: { writeCount: 1 } },
      { new: true }
    );

    if (!updated) return res.status(404).json({ success:false, message:'Card not found' });

    res.json({ success:true, message:'NFC write confirmed and card activated', card: updated });
  } catch (err) {
    console.error('confirm-nfc-write err', err);
    res.status(500).json({ success:false, message:'Error confirming NFC write', error: err.message });
  }
});

// 3) Read card by tagId (public fallback)
router.get('/card/:tagId', async (req, res) => {
  try {
    const { tagId } = req.params;
    const card = await NFCCard.findOne({ tagId, isActive: true });
    if (!card) return res.status(404).json({ success:false, message:'Card not found or not active' });

    res.json({ success:true, data: card.cardData, tagId: card.tagId, lastUpdated: card.lastWritten });
  } catch (err) {
    console.error('get card err', err);
    res.status(500).json({ success:false, message:'Error reading card', error: err.message });
  }
});

// 4) List all cards (demo admin endpoint)
router.get('/list', async (req, res) => {
  try {
    const cards = await NFCCard.find().sort({ createdAt: -1 }).limit(200);
    res.json({ success:true, data: cards });
  } catch (err) {
    res.status(500).json({ success:false, message: err.message });
  }
});


module.exports = router;
