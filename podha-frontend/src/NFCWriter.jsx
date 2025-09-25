import React, { useState, useEffect, useRef } from "react";

/**
 * NFCWriter
 * Props:
 *  - cardData (object) : data to write
 *  - onSuccess (fn)    : called with { tagId, cardId, payload } or parsed read result
 *  - onError (fn)      : called with error message
 *  - backendAuth (bool): include Authorization header if true (token from localStorage)
 *
 * Notes:
 *  - Works with modern Web NFC (NDEFWriter or NDEFReader.write).
 *  - Frontend will call your /api/nfc/prepare-nfc-write then write to tag then /api/nfc/confirm-nfc-write.
 *  - Open page over HTTPS or Chrome on Android (localhost on Android works too).
 */

function safeParseJson(text) {
  try {
    return JSON.parse(text);
  } catch (err) {
    return null;
  }
}

function getAuthHeaders(backendAuth) {
  const headers = { "Content-Type": "application/json" };
  if (backendAuth) {
    const token = localStorage.getItem("token");
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

async function fetchJsonSafe(url, options = {}) {
  const res = await fetch(url, options);
  const text = await res.text();
  const contentType = res.headers.get("content-type") || "";
  let json = null;
  if (text) {
    if (contentType.includes("application/json")) {
      json = safeParseJson(text);
    } else {
      // backend sometimes returns plain text (helpful for debugging)
      json = { __raw: text };
    }
  }
  return { ok: res.ok, status: res.status, json, res };
}

export default function NFCWriter({
  cardData,
  onSuccess = () => {},
  onError = () => {},
  backendAuth = true,
}) {
  const [isWriting, setIsWriting] = useState(false);
  const [isReading, setIsReading] = useState(false);
  const [nfcSupported, setNfcSupported] = useState(false);
  const readerRef = useRef(null);

  useEffect(() => {
    // feature detection: either NDEFWriter or NDEFReader with .write
    const canWrite =
      typeof window !== "undefined" &&
      (!!window.NDEFWriter ||
        (!!window.NDEFReader &&
          typeof window.NDEFReader.prototype.write === "function"));
    const canRead = typeof window !== "undefined" && !!window.NDEFReader;
    setNfcSupported(canWrite || canRead);
    return () => {
      // cleanup
      try {
        if (readerRef.current) {
          readerRef.current.onreading = null;
          readerRef.current.onreadingerror = null;
        }
      } catch (e) {}
    };
  }, []);

  // Backend prepare
  const prepareBackend = async () => {
    const { ok, status, json } = await fetchJsonSafe("/api/nfc/prepare-nfc-write", {
      method: "POST",
      headers: getAuthHeaders(backendAuth),
      body: JSON.stringify({ cardData }),
    });

    if (!ok) {
      const msg =
        (json && (json.message || json.error || json.__raw)) ||
        `prepare failed (${status})`;
      throw new Error(msg);
    }
    if (!json || json.success !== true) {
      const msg = (json && (json.message || json.error || json.__raw)) || "prepare failed (no success)";
      throw new Error(msg);
    }
    // expected: { success:true, nfcData:..., cardId, tagId }
    return json;
  };

  // Backend confirm
  const confirmBackend = async ({ tagId, cardId }) => {
    const { ok, status, json } = await fetchJsonSafe("/api/nfc/confirm-nfc-write", {
      method: "POST",
      headers: getAuthHeaders(backendAuth),
      body: JSON.stringify({ tagId, cardId }),
    });

    if (!ok) {
      const msg =
        (json && (json.message || json.error || json.__raw)) ||
        `confirm failed (${status})`;
      throw new Error(msg);
    }
    if (!json || json.success !== true) {
      const msg = (json && (json.message || json.error || json.__raw)) || "confirm failed (no success)";
      throw new Error(msg);
    }
    return json;
  };

  // Helper to actually write to the tag using whatever API exists
  const webNfcWrite = async (jsonString) => {
    // prefer NDEFWriter when present
    if (window.NDEFWriter) {
      const writer = new window.NDEFWriter();
      // some implementations accept a string, some expect records
      try {
        // try simple write with the string as text (broadest)
        await writer.write(jsonString);
        return;
      } catch (err) {
        // fallback to structured records (mime)
      }

      try {
        await writer.write({
          records: [
            {
              recordType: "mime",
              mediaType: "application/json",
              data: new TextEncoder().encode(jsonString),
            },
          ],
        });
        return;
      } catch (err) {
        throw err;
      }
    }

    // fallback: NDEFReader.prototype.write (older approach in some builds)
    if (window.NDEFReader && typeof window.NDEFReader.prototype.write === "function") {
      const reader = new window.NDEFReader();
      try {
        // Many browsers accept a string directly here
        await reader.write(jsonString);
        return;
      } catch (err) {
        // fallback to records
      }

      try {
        await reader.write({
          records: [
            {
              recordType: "mime",
              mediaType: "application/json",
              data: new TextEncoder().encode(jsonString),
            },
          ],
        });
        return;
      } catch (err) {
        throw err;
      }
    }

    throw new Error("No Web NFC writer available in this browser.");
  };

  // Public write function
  const writeToNFC = async () => {
    if (!nfcSupported) {
      const msg =
        "Web NFC not supported. Use Chrome on Android (secure context) or a supported Chromium build.";
      onError(msg);
      return { success: false, error: msg };
    }

    setIsWriting(true);
    try {
      // 1) ask backend to prepare (creates DB draft & returns tagId/cardId/payload)
      const prepareResult = await prepareBackend();
      const tagId = prepareResult.tagId || prepareResult.nfcData?.payload?.tagId || prepareResult.tag;
      const cardId = prepareResult.cardId || prepareResult._id || prepareResult.id;

      if (!tagId || !cardId) {
        // backend should return cardId & tagId — but fallback to values in nfcData
        console.warn("prepare response missing tagId/cardId", prepareResult);
      }

      // 2) prepare JSON to write (use the payload from backend if available)
      let payloadObj = null;
      if (prepareResult.nfcData && prepareResult.nfcData.payload) {
        payloadObj = prepareResult.nfcData.payload;
        // ensure data is up-to-date from local cardData
        payloadObj.data = cardData;
      } else {
        payloadObj = {
          type: "podha/business-card",
          version: "1.0",
          tagId: tagId || `podha_${Date.now()}`,
          timestamp: new Date().toISOString(),
          data: cardData,
        };
      }

      const jsonString = JSON.stringify(payloadObj);

      // 3) prompt user & write to physical tag
      await webNfcWrite(jsonString);

      // 4) confirm with backend that write was completed
      await confirmBackend({ tagId, cardId });

      const result = { message: "NFC write successful", tagId, cardId, payload: payloadObj };
      onSuccess(result);
      return { success: true, ...result };
    } catch (err) {
      console.error("NFC write flow error:", err);
      const msg = err?.message || String(err);
      onError(msg);
      return { success: false, error: msg };
    } finally {
      setIsWriting(false);
    }
  };

  // Read function (returns parsed JSON or text)
  const readFromNFC = async ({ timeoutMs = 30000 } = {}) => {
    if (!("NDEFReader" in window)) {
      const msg = "Web NFC read not supported in this browser.";
      onError(msg);
      return null;
    }

    setIsReading(true);
    try {
      const ndef = new window.NDEFReader();
      readerRef.current = ndef;

      await ndef.scan();

      const parsed = await new Promise((resolve, reject) => {
        let settled = false;
        const timer = setTimeout(() => {
          if (!settled) {
            settled = true;
            try {
              ndef.onreading = null;
              ndef.onreadingerror = null;
            } catch (e) {}
            reject(new Error("NFC read timed out"));
          }
        }, timeoutMs);

        ndef.onreadingerror = (ev) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          reject(new Error("NFC reading error"));
        };

        ndef.onreading = (event) => {
          if (settled) return;
          try {
            const decoder = new TextDecoder();
            for (const record of event.message.records) {
              // mime/application/json
              if (
                record.recordType === "mime" &&
                (record.mediaType === "application/json" || record.mediaType?.includes("json"))
              ) {
                const text = typeof record.data === "string" ? record.data : decoder.decode(record.data);
                const parsed = safeParseJson(text);
                settled = true;
                clearTimeout(timer);
                try {
                  ndef.onreading = null;
                  ndef.onreadingerror = null;
                } catch (e) {}
                resolve(parsed || { text });
                return;
              }

              // text record
              if (record.recordType === "text") {
                const text = decoder.decode(record.data);
                const parsed = safeParseJson(text);
                settled = true;
                clearTimeout(timer);
                try {
                  ndef.onreading = null;
                  ndef.onreadingerror = null;
                } catch (e) {}
                resolve(parsed || { text });
                return;
              }
            }
            // no suitable record found — keep waiting
          } catch (err) {
            if (!settled) {
              settled = true;
              clearTimeout(timer);
              try {
                ndef.onreading = null;
                ndef.onreadingerror = null;
              } catch (e) {}
              reject(err);
            }
          }
        };
      });

      onSuccess(parsed);
      return parsed;
    } catch (err) {
      console.error("NFC read failed:", err);
      onError(err?.message || String(err));
      return null;
    } finally {
      setIsReading(false);
      try {
        if (readerRef.current) {
          readerRef.current.onreading = null;
          readerRef.current.onreadingerror = null;
        }
      } catch (e) {}
    }
  };

  // Render
  if (!nfcSupported) {
    return (
      <div className="nfc-writer-block">
        <p style={{ color: "#ffc107", margin: 0 }}>
          ⚠️ Web NFC not supported in this browser. Use Chrome on Android (secure context).
        </p>
      </div>
    );
  }

  return (
    <div className="nfc-writer-block" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <button
        onClick={writeToNFC}
        disabled={isWriting || isReading}
        style={{
          padding: "12px 16px",
          background: "#ff6b35",
          color: "white",
          border: "none",
          borderRadius: 10,
          fontWeight: 700,
          cursor: isWriting ? "progress" : "pointer",
        }}
      >
        {isWriting ? "Writing to NFC…" : "📱 Write to NFC Tag"}
      </button>

      <button
        onClick={() => readFromNFC({ timeoutMs: 30000 })}
        disabled={isReading || isWriting}
        style={{
          padding: "10px 14px",
          background: "#222",
          color: "white",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 10,
          cursor: isReading ? "progress" : "pointer",
        }}
      >
        {isReading ? "Scanning for NFC…" : "📖 Read NFC Tag"}
      </button>

      <div style={{ fontSize: 12, color: "#999" }}>
        <div>Tip: open this page over HTTPS or on Chrome for Android (localhost ok for dev).</div>
        <div>If your server has no auth, set backendAuth={false}.</div>
      </div>
    </div>
  );
}
