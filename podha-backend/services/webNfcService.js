// services/webNfcService.js
const { TextEncoder } = require('util'); // node's TextEncoder

class WebNFCService {
  // prepare an NDEF message (mime-type application/json) payload
  prepareWriteData({ tagId, cardData }) {
    // a simple JSON payload structure
    const payload = {
      type: 'podha/business-card',
      version: '1.0',
      tagId,
      timestamp: new Date().toISOString(),
      data: cardData
    };

    // encode JSON as base64 or raw bytes — frontend will expect JSON string
    const jsonString = JSON.stringify(payload);

    // return both JSON and a base64 representation (frontend can use whichever)
    const base64 = Buffer.from(jsonString).toString('base64');

    return {
      success: true,
      payload,
      jsonString,
      base64,
      mimeType: 'application/json'
    };
  }

  // validate structure from a tag read string
  validateRead(jsonString) {
    try {
      const parsed = JSON.parse(jsonString);
      return parsed && parsed.type === 'podha/business-card' && parsed.data;
    } catch (err) {
      return false;
    }
  }
}

module.exports = new WebNFCService();
