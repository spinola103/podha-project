const nfc = require('nfc-pcsc');
const ndef = require('ndef-lib');

class NFCService {
    constructor() {
        this.reader = null;
        this.isReady = false;
        this.init();
    }

    init() {
        nfc.NFC.on('reader', reader => {
            this.reader = reader;
            console.log('NFC Reader detected:', reader.name);

            reader.on('card', async card => {
                console.log('Card detected:', card.uid);
                // Handle card detection
            });

            reader.on('card.off', card => {
                console.log('Card removed:', card.uid);
            });

            reader.on('error', err => {
                console.error('Reader error:', err);
            });

            reader.on('end', () => {
                console.log('Reader disconnected');
            });

            this.isReady = true;
        });

        nfc.NFC.on('error', err => {
            console.error('NFC error:', err);
            this.isReady = false;
        });
    }

    // Write data to NFC card
    async writeToCard(tagId, cardData) {
        return new Promise((resolve, reject) => {
            if (!this.reader || !this.isReady) {
                return reject(new Error('NFC reader not ready'));
            }

            try {
                // Convert card data to NDEF format
                const records = [
                    ndef.createTextRecord(JSON.stringify({
                        tagId: tagId,
                        type: 'podha_card',
                        timestamp: Date.now(),
                        data: cardData
                    }))
                ];

                const message = ndef.encodeMessage(records);
                
                this.reader.write(message, (error) => {
                    if (error) {
                        console.error('Write error:', error);
                        reject(error);
                    } else {
                        console.log('Data written successfully to tag:', tagId);
                        resolve({
                            success: true,
                            tagId: tagId,
                            writtenAt: new Date()
                        });
                    }
                });
            } catch (error) {
                reject(error);
            }
        });
    }

    // Read data from NFC card
    async readFromCard() {
        return new Promise((resolve, reject) => {
            if (!this.reader || !this.isReady) {
                return reject(new Error('NFC reader not ready'));
            }

            this.reader.read((error, data) => {
                if (error) {
                    reject(error);
                } else {
                    try {
                        const records = ndef.decodeMessage(data);
                        const textRecord = records.find(record => record.type === 'T');
                        if (textRecord) {
                            const cardData = JSON.parse(textRecord.value);
                            resolve(cardData);
                        } else {
                            reject(new Error('No valid data found on card'));
                        }
                    } catch (parseError) {
                        reject(parseError);
                    }
                }
            });
        });
    }
}

module.exports = new NFCService();