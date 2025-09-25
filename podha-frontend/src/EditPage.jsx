// src/EditPage.jsx
import React, { useState, useRef, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import NFCWriterWriteOnly from "./NFCWriter";
import { API_BASE } from "./config";

export default function EditPage({ onNavigateBack, onNavigateToSaveContact }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const urlTagId = searchParams.get("tagId") || null;

  // DEV toggle: set true to simulate NFC (no physical tag needed)
  const SKIP_NFC_IN_DEV = true;

  const [formData, setFormData] = useState({
    name: "",
    jobTitle: "",
    linkedIn: "",
    tgId: "",
    email: ""
  });

  const [profileImage, setProfileImage] = useState(
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face"
  );

  const [isWorking, setIsWorking] = useState(false);
  const [prepared, setPrepared] = useState(null);
  const [showNFCWriter, setShowNFCWriter] = useState(false);
  const [walletAddress, setWalletAddress] = useState(null);
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);

  useEffect(() => {
    // Attempt to get Phantom wallet (non-blocking)
    (async function tryWallet() {
      if (window?.solana && window.solana.isPhantom) {
        try {
          const resp = await window.solana.connect({ onlyIfTrusted: true });
          setWalletAddress(resp?.publicKey?.toString() || null);
        } catch (e) {
          // ignore
        }
      }
    })();
  }, []);

  // helpers
  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError("");
  };

  const triggerFilePicker = () => fileInputRef.current?.click();

  const handleFileChange = (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      alert("Please select an image file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setProfileImage(reader.result);
    reader.readAsDataURL(f);
  };

  const buildCardData = () => ({
    name: formData.name?.trim(),
    title: formData.jobTitle || "",
    company: formData.linkedIn || "",
    tgId: formData.tgId || "",
    email: formData.email?.trim(),
    profileImage,
    walletAddress: walletAddress || null
  });

  // safe API helper that returns parsed json or throws
  const apiCall = async (path, options = {}) => {
    const url = `${API_BASE}${path}`;
    const res = await fetch(url, options);
    const text = await res.text();
    const json = text ? JSON.parse(text) : null;
    if (!res.ok) {
      throw new Error(json?.message || json?.error || `HTTP ${res.status}`);
    }
    return json;
  };

  // When user presses "Write to NFC Tag"
  const handleStartNFC = async () => {
    if (!formData.name?.trim()) { setError("Please enter your name"); return; }
    if (!formData.email?.trim()) { setError("Please enter your email"); return; }

    setIsWorking(true);
    setError("");
    const cardData = buildCardData();

    try {
      // 1) PREPARE on backend (creates DB record and tagId)
      const json = await apiCall("/api/nfc/prepare-nfc-write", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cardData, tagId: urlTagId || undefined })
      });

      if (!json || !json.success) {
        throw new Error(json?.message || "Prepare failed");
      }

      // store prepared info
      setPrepared({
        tagId: json.tagId,
        cardId: json.cardId,
        nfcData: json.nfcData
      });

      // if dev mode, skip real NFC. Confirm immediately and navigate.
      if (SKIP_NFC_IN_DEV) {
        const confirmJson = await apiCall("/api/nfc/confirm-nfc-write", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tagId: json.tagId, cardId: json.cardId })
        });

        if (!confirmJson || !confirmJson.success) throw new Error(confirmJson?.message || "Confirm failed");
        // go to save contact page with tagId
        const tid = json.tagId;
        if (onNavigateToSaveContact) onNavigateToSaveContact(tid);
        else navigate(`/save?tagId=${encodeURIComponent(tid)}`);
        return;
      }

      // otherwise show NFC writer UI to perform actual device write
      setShowNFCWriter(true);
    } catch (err) {
      console.error("Prepare/Save error:", err);
      setError("Save failed: " + (err?.message || "Unknown error"));
    } finally {
      setIsWorking(false);
    }
  };

  const handleNFCSuccess = (result) => {
    const tid = result?.tagId || prepared?.tagId;
    if (onNavigateToSaveContact) onNavigateToSaveContact(tid);
    else navigate(`/save?tagId=${encodeURIComponent(tid)}`);
  };

  const handleNFCError = (err) => {
    console.error("NFC error:", err);
    setError("NFC write failed: " + (err?.message || err));
  };

  const handleCancelNFC = () => {
    setShowNFCWriter(false);
    setPrepared(null);
    setError("");
  };

  return (
    <div className="page">
      <div className="container">
        {/* Header */}
        <div className="header">
          <button className="back-btn" onClick={onNavigateBack || (() => window.history.back())} aria-label="Back">
            <span>←</span>
          </button>
          <div className="header-info">
            <h1>Edit NFC Card</h1>
            {urlTagId && <div className="tag-id">Tag: {urlTagId}</div>}
            {walletAddress && (
              <div className="wallet-display">
                <span className="wallet-badge">👛 Wallet Connected</span>
              </div>
            )}
          </div>
        </div>

        {/* Error */}
        {error && (<div className="error-message">{error}</div>)}

        {/* Profile */}
        <div className="profile-section">
          <div className="profile-image-container">
            <div className="profile-image-wrapper">
              <img src={profileImage} alt="Profile" className="profile-image" />
              <button className="edit-image-btn" onClick={triggerFilePicker}>Edit</button>
            </div>
            <input type="file" accept="image/*" ref={fileInputRef} style={{ display: "none" }} onChange={handleFileChange} />
          </div>
        </div>

        {/* Form fields */}
        <div className="form-section">
          <div className="form-group">
            <label>Name *</label>
            <input className="form-input" type="text" placeholder="Enter your name" value={formData.name} onChange={(e) => handleInputChange("name", e.target.value)} />
          </div>

          <div className="form-group">
            <label>Email *</label>
            <input className="form-input" type="email" placeholder="Enter your email" value={formData.email} onChange={(e) => handleInputChange("email", e.target.value)} />
          </div>

          <div className="form-group">
            <label>Job Title</label>
            <input className="form-input" type="text" placeholder="Enter your job title" value={formData.jobTitle} onChange={(e) => handleInputChange("jobTitle", e.target.value)} />
          </div>

          <div className="form-group">
            <label>LinkedIn / Company</label>
            <input className="form-input" type="text" placeholder="LinkedIn or Company" value={formData.linkedIn} onChange={(e) => handleInputChange("linkedIn", e.target.value)} />
          </div>

          <div className="form-group">
            <label>Telegram ID</label>
            <input className="form-input" type="text" placeholder="Enter Telegram ID" value={formData.tgId} onChange={(e) => handleInputChange("tgId", e.target.value)} />
          </div>
        </div>

        {/* NFC Writer Section */}
        {showNFCWriter ? (
          <div className="nfc-writer-section">
            <h3 className="nfc-title">Tap NFC tag to write</h3>
            <p className="nfc-instructions">Hold your NFC tag near the device to write your contact information</p>
            <NFCWriterWriteOnly
              cardData={buildCardData()}
              onSuccess={handleNFCSuccess}
              onError={handleNFCError}
              backendAuth={false}
              prepared={prepared}
              campaignBaseUrl={window.location.origin + "/campaign"}
            />
            <button className="cancel-nfc-btn" onClick={handleCancelNFC}>Cancel NFC Write</button>
          </div>
        ) : (
          <div className="action-section">
            <button className="write-nfc-btn" onClick={handleStartNFC} disabled={isWorking}>
              {isWorking ? (<><div className="spinner" /> Preparing…</>) : ("Write to NFC Tag")}
            </button>
            {SKIP_NFC_IN_DEV && (<div className="dev-notice">Development mode: NFC writing is simulated</div>)}
          </div>
        )}
      </div>

      <style jsx>{`
        .page {
          min-height: 100vh;
          background: #0f0f0f;
          color: #ffffff;
          font-family: -apple-system, BlinkMacSystemFont, sans-serif;
          padding: 20px;
          display: flex;
          justify-content: center;
          align-items: flex-start;
        }

        .container {
          width: 100%;
          max-width: 400px;
          background: #1a1a1a;
          border-radius: 20px;
          border: 1px solid #333;
          padding: 30px 25px;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
          display: flex;
          flex-direction: column;
          min-height: auto;
        }

        .header {
          display: flex;
          align-items: flex-start;
          gap: 15px;
          margin-bottom: 20px;
        }

        .back-btn {
          width: 40px;
          height: 40px;
          border-radius: 12px;
          background: #333;
          border: 1px solid #444;
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          font-size: 18px;
          transition: all 0.2s ease;
          flex-shrink: 0;
        }

        .back-btn:hover {
          background: #444;
        }

        .header-info {
          flex: 1;
        }

        .header-info h1 {
          font-size: 22px;
          font-weight: 600;
          margin: 0 0 8px 0;
        }

        .tag-id {
          font-size: 12px;
          color: #ccc;
          margin-bottom: 5px;
        }

        .wallet-badge {
          background: #4caf50;
          color: white;
          padding: 4px 10px;
          border-radius: 12px;
          font-size: 12px;
          font-weight: 500;
        }

        .error-message {
          background: #d32f2f;
          color: white;
          padding: 12px;
          border-radius: 8px;
          margin-bottom: 20px;
          font-size: 14px;
        }

        .profile-section {
          margin-bottom: 30px;
          text-align: center;
        }

        .profile-image-wrapper {
          position: relative;
          display: inline-block;
        }

        .profile-image {
          width: 100px;
          height: 100px;
          border-radius: 50%;
          object-fit: cover;
          border: 3px solid #333;
        }

        .edit-image-btn {
          position: absolute;
          bottom: 5px;
          right: 5px;
          background: #333;
          border: 1px solid #444;
          border-radius: 6px;
          color: #fff;
          padding: 4px 8px;
          font-size: 12px;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .edit-image-btn:hover {
          background: #444;
        }

        .form-section {
          margin-bottom: 30px;
          flex: 1;
        }

        .form-group {
          margin-bottom: 20px;
        }

        .form-group label {
          display: block;
          font-size: 14px;
          color: #ccc;
          margin-bottom: 8px;
          font-weight: 500;
        }

        .form-input {
          width: 100%;
          padding: 14px;
          background: #2a2a2a;
          border: 1px solid #444;
          border-radius: 10px;
          color: #fff;
          font-size: 16px;
          outline: none;
          transition: border-color 0.2s ease;
        }

        .form-input:focus {
          border-color: #007AFF;
        }

        .action-section {
          margin-top: auto;
          padding-top: 20px;
        }

        .write-nfc-btn {
          width: 100%;
          padding: 16px;
          background: #fff;
          border: none;
          border-radius: 12px;
          color: #000;
          font-size: 16px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }

        .write-nfc-btn:hover:not(:disabled) {
          background: #f0f0f0;
          transform: translateY(-1px);
        }

        .write-nfc-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none;
        }

        .nfc-writer-section {
          margin-top: auto;
          padding-top: 20px;
          text-align: center;
          border-top: 1px solid #333;
        }

        .nfc-title {
          color: #fff;
          margin-bottom: 8px;
          font-size: 16px;
          font-weight: 500;
        }

        .nfc-instructions {
          color: #ccc;
          font-size: 14px;
          margin-bottom: 20px;
        }

        .cancel-nfc-btn {
          width: 100%;
          padding: 12px;
          background: transparent;
          border: 1px solid #444;
          border-radius: 10px;
          color: #ccc;
          font-size: 14px;
          cursor: pointer;
          margin-top: 12px;
          transition: all 0.2s ease;
        }

        .cancel-nfc-btn:hover {
          background: #2a2a2a;
        }

        .dev-notice {
          text-align: center;
          color: #ffa500;
          font-size: 12px;
          margin-top: 8px;
        }

        .spinner {
          width: 16px;
          height: 16px;
          border: 2px solid rgba(0, 0, 0, 0.2);
          border-top: 2px solid #000;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }

        @media (max-width: 480px) {
          .container {
            margin: 10px;
            padding: 20px;
          }
          
          .page {
            padding: 10px;
            align-items: flex-start;
          }
          
          .form-input {
            padding: 12px;
            font-size: 15px;
          }
          
          .write-nfc-btn {
            padding: 14px;
            font-size: 15px;
          }
        }
      `}</style>
    </div>
  );
}