class FrontendNFCService {
    constructor() {
        this.isSupported = 'nfc' in navigator;
        this.reader = null;
    }

    // Check if Web NFC is supported
    checkSupport() {
        return this.isSupported;
    }

    // Write data to NFC tag
    async writeToTag(cardData) {
        if (!this.isSupported) {
            throw new Error('Web NFC is not supported in this browser');
        }

        try {
            const encoder = new TextEncoder();
            const ndef = new NDEFReader();
            
            await ndef.write({
                records: [{
                    recordType: "mime",
                    mediaType: "application/json",
                    data: encoder.encode(JSON.stringify({
                        type: "podha/business-card",
                        version: "1.0",
                        timestamp: new Date().toISOString(),
                        data: cardData
                    }))
                }]
            });

            return { success: true, message: 'Data written to NFC tag successfully' };
        } catch (error) {
            console.error('Write error:', error);
            return { success: false, error: error.message };
        }
    }

    // Read data from NFC tag
    async readFromTag() {
        if (!this.isSupported) {
            throw new Error('Web NFC is not supported in this browser');
        }

        return new Promise((resolve, reject) => {
            const ndef = new NDEFReader();
            
            ndef.scan()
                .then(() => {
                    ndef.onreading = (event) => {
                        const decoder = new TextDecoder();
                        for (const record of event.message.records) {
                            if (record.recordType === "mime" && record.mediaType === "application/json") {
                                try {
                                    const data = JSON.parse(decoder.decode(record.data));
                                    resolve({ success: true, data: data });
                                } catch (error) {
                                    reject(new Error('Failed to parse NFC data'));
                                }
                            }
                        }
                    };

                    ndef.onreadingerror = (error) => {
                        reject(new Error(`Read error: ${error.message}`));
                    };
                })
                .catch(error => {
                    reject(error);
                });
        });
    }

    // Start watching for NFC tags
    async startWatching(callback) {
        if (!this.isSupported) return;

        try {
            const ndef = new NDEFReader();
            await ndef.scan();
            
            ndef.onreading = (event) => {
                const decoder = new TextDecoder();
                for (const record of event.message.records) {
                    if (record.recordType === "mime" && record.mediaType === "application/json") {
                        try {
                            const data = JSON.parse(decoder.decode(record.data));
                            callback({ success: true, data: data });
                        } catch (error) {
                            callback({ success: false, error: 'Parse error' });
                        }
                    }
                }
            };
        } catch (error) {
            console.error('Watch error:', error);
        }
    }
}

// Export for use in browser
if (typeof window !== 'undefined') {
    window.FrontendNFCService = FrontendNFCService;
}