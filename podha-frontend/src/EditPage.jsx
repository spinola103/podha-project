// src/pages/EditPage.jsx
import React, { useState, useRef, useEffect } from "react";
import NFCWriter from "./NFCWriter"; // adjust path if needed

export default function EditPage({ onNavigateBack, onNavigateToSaveContact }) {
  const [formData, setFormData] = useState({
    name: "",
    jobTitle: "",
    linkedIn: "",
    tgId: "",
    email: "",
  });

  const [isSaving, setIsSaving] = useState(false);
  const [showNFCWriter, setShowNFCWriter] = useState(false);
  const [savedCardData, setSavedCardData] = useState(null);
  const [profileImage, setProfileImage] = useState(
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face"
  );
  const [walletAddress, setWalletAddress] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    // optionally attempt to connect Phantom; keep non-blocking
    (async function tryWallet() {
      if (window?.solana && window.solana.isPhantom) {
        try {
          const resp = await window.solana.connect({ onlyIfTrusted: true });
          setWalletAddress(resp?.publicKey?.toString() || null);
        } catch (e) {
          // ignore - user not connected / not trusted
        }
      }
    })();
  }, []);

  const loadSavedData = async () => {
    if (!walletAddress) return;
    try {
      const res = await fetch(`/api/card-data/${walletAddress}`);
      if (!res.ok) return;
      const json = await res.json();
      if (json && typeof json === "object") {
        setFormData((prev) => ({ ...prev, ...json }));
        if (json.profileImage) setProfileImage(json.profileImage);
      }
    } catch (err) {
      console.warn("loadSavedData error:", err);
    }
  };

  useEffect(() => {
    if (walletAddress) loadSavedData();
  }, [walletAddress]);

  const handleInputChange = (field, value) =>
    setFormData((prev) => ({ ...prev, [field]: value }));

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

  const handleStartNFC = async () => {
    // basic validation
    if (!formData.name?.trim() || !formData.email?.trim()) {
      alert("Please provide at least Name and Email to write to NFC tag.");
      return;
    }

    setIsSaving(true);

    const cardData = {
      name: formData.name,
      title: formData.jobTitle,
      company: formData.linkedIn || "",
      tgId: formData.tgId || "",
      email: formData.email,
      profileImage,
      walletAddress: walletAddress || null,
    };

    setSavedCardData(cardData);
    setShowNFCWriter(true);
    setIsSaving(false);
  };

  const handleNFCSuccess = (result) => {
    console.log("NFC Write successful:", result);
    alert(`NFC write successful! Tag ID: ${result.tagId || "unknown"}`);
    if (onNavigateToSaveContact) onNavigateToSaveContact(result.tagId || null);
  };

  const handleNFCError = (err) => {
    console.error("NFC error:", err);
    alert("NFC write/read failed: " + (err?.message || err));
  };

  return (
    <div className="page">
      <div className="container">
        {/* Header */}
        <div className="header">
          <button className="back-btn" onClick={onNavigateBack} aria-label="Back">
            <span>←</span>
          </button>
          <div className="header-info">
            <h1>Edit NFC Card</h1>
            {walletAddress && (
              <div className="wallet-display">
                <span className="wallet-badge">👛 Wallet Connected</span>
              </div>
            )}
          </div>
        </div>

        {/* Profile */}
        <div className="profile-section">
          <div className="profile-image-container">
            <div className="profile-image-wrapper">
              <img src={profileImage} alt="Profile" className="profile-image" />
              <button className="edit-image-btn" onClick={triggerFilePicker}>
                Edit
              </button>
            </div>
            <input
              type="file"
              accept="image/*"
              ref={fileInputRef}
              style={{ display: "none" }}
              onChange={handleFileChange}
            />
          </div>
        </div>

        {/* Form */}
        <div className="form-section">
          <div className="form-group">
            <label>Name</label>
            <input
              className="form-input"
              type="text"
              placeholder="Enter your name"
              value={formData.name}
              onChange={(e) => handleInputChange("name", e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Job Title</label>
            <input
              className="form-input"
              type="text"
              placeholder="Enter your job title"
              value={formData.jobTitle}
              onChange={(e) => handleInputChange("jobTitle", e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>LinkedIn (or Company)</label>
            <input
              className="form-input"
              type="text"
              placeholder="LinkedIn or Company"
              value={formData.linkedIn}
              onChange={(e) => handleInputChange("linkedIn", e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Telegram ID</label>
            <input
              className="form-input"
              type="text"
              placeholder="Enter Telegram ID"
              value={formData.tgId}
              onChange={(e) => handleInputChange("tgId", e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Email Id</label>
            <input
              className="form-input"
              type="email"
              placeholder="Enter your email"
              value={formData.email}
              onChange={(e) => handleInputChange("email", e.target.value)}
            />
          </div>
        </div>

        {/* NFC Writer Section - Positioned at the bottom */}
        {showNFCWriter ? (
          <div className="nfc-writer-section">
            <h3 className="nfc-title">Tap NFC tag to write</h3>
            <NFCWriter
              cardData={savedCardData}
              onSuccess={handleNFCSuccess}
              onError={handleNFCError}
              backendAuth={false}
            />
            <button
              className="cancel-nfc-btn"
              onClick={() => setShowNFCWriter(false)}
            >
              Cancel
            </button>
          </div>
        ) : (
          <div className="action-section">
            <button 
              className="write-nfc-btn" 
              onClick={handleStartNFC} 
              disabled={isSaving}
            >
              {isSaving ? (
                <>
                  <div className="spinner" /> Preparing…
                </>
              ) : (
                "Write to NFC Tag"
              )}
            </button>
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
          margin-bottom: 30px;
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

        .header-info {
          flex: 1;
        }

        .header-info h1 {
          font-size: 22px;
          font-weight: 600;
          margin: 0 0 8px 0;
        }

        .wallet-badge {
          background: #4caf50;
          color: white;
          padding: 4px 10px;
          border-radius: 12px;
          font-size: 12px;
          font-weight: 500;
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

        /* Action Section - Fixed at bottom */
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

        /* NFC Writer Section */
        .nfc-writer-section {
          margin-top: auto;
          padding-top: 20px;
          text-align: center;
          border-top: 1px solid #333;
        }

        .nfc-title {
          color: #fff;
          margin-bottom: 16px;
          font-size: 16px;
          font-weight: 500;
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

        .spinner {
          width: 16px;
          height: 16px;
          border: 2px solid rgba(0, 0, 0, 0.2);
          border-top: 2px solid #000;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          display: inline-block;
          margin-right: 8px;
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

        @media (max-height: 700px) {
          .page {
            align-items: flex-start;
            padding: 10px;
          }
          
          .container {
            min-height: auto;
          }
        }
      `}</style>
    </div>
  );
}