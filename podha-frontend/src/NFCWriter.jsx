// src/NFCWriterWriteOnly.jsx
import React, { useState } from 'react';
import { API_BASE } from './config';

export default function NFCWriterWriter({
  cardData,
  onSuccess = ()=>{},
  onError = ()=>{},
  backendAuth = false,
  prepared = null, // optional prepared info from server
  campaignBaseUrl = window.location.origin + '/campaign'
}) {
  const [isWriting, setIsWriting] = useState(false);

  const getHeaders = () => {
    const h = { 'Content-Type': 'application/json' };
    if (backendAuth) {
      const t = localStorage.getItem('token');
      if (t) h.Authorization = `Bearer ${t}`;
    }
    return h;
  };

  const prepareOnServer = async () => {
    const res = await fetch(`${API_BASE}/api/nfc/prepare-nfc-write`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ cardData })
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.message || 'prepare failed');
    return json;
  };

  const confirmOnServer = async ({ tagId, cardId }) => {
    const res = await fetch(`${API_BASE}/api/nfc/confirm-nfc-write`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ tagId, cardId })
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.message || 'confirm failed');
    return json;
  };

  const handleWrite = async () => {
    if (!('NDEFReader' in window || 'NDEFWriter' in window)) {
      onError('Web NFC unsupported — use Chrome on Android (HTTPS).');
      return;
    }

    setIsWriting(true);
    try {
      // prepare
      const prep = prepared || await prepareOnServer();
      const tagId = prep.tagId;
      const cardId = prep.cardId;

      // payload
      const payload = {
        type: 'podha/business-card',
        version: '1.0',
        tagId,
        timestamp: new Date().toISOString(),
        data: {
          name: cardData.name,
          email: cardData.email,
          title: cardData.title || '',
          company: cardData.company || ''
        }
      };

      const jsonString = JSON.stringify(payload);
      const uri = `${campaignBaseUrl}?tagId=${encodeURIComponent(tagId)}`;

      // choose writer
      let writer;
      if ('NDEFReader' in window && typeof window.NDEFReader.prototype.write === 'function') {
        writer = new window.NDEFReader();
      } else if ('NDEFWriter' in window) {
        writer = new window.NDEFWriter();
      } else {
        throw new Error('No Web NFC writer available');
      }

      // write mime JSON + url
      await writer.write({
        records: [
          { recordType: 'mime', mediaType: 'application/json', data: jsonString },
          { recordType: 'url', data: uri }
        ]
      });

      // confirm on server
      await confirmOnServer({ tagId, cardId });

      onSuccess({ tagId, cardId, payload });
    } catch (err) {
      console.error('NFC write error', err);
      onError(err.message || String(err));
    } finally {
      setIsWriting(false);
    }
  };

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
      <button onClick={handleWrite} disabled={isWriting} style={{ padding:12, background:'#ff6b35', color:'#fff', border:0, borderRadius:8 }}>
        {isWriting ? 'Writing to NFC…' : 'Write to NFC Tag'}
      </button>
      <div style={{ fontSize:12, color:'#ccc' }}>
        Tip: use Chrome on Android, open over HTTPS (or localhost). If your device supports Web NFC it will prompt to tap a tag.
      </div>
    </div>
  );
}
