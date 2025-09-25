// src/SaveContactPage.jsx
import React, { useState, useEffect } from 'react';
import { useSearchParams } from "react-router-dom";
import NFCWriter from './NFCWriter';
import { API_BASE } from './config';

export default function SaveContactPage({ onNavigateBack }) {
  const [searchParams] = useSearchParams();
  const tagId = searchParams.get("tagId");
  const [cardData, setCardData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [contactSaved, setContactSaved] = useState(false);
  const [saveStatus, setSaveStatus] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadCardData = async () => {
      if (!tagId) {
        setError("No tag ID provided");
        setIsLoading(false);
        return;
      }

      try {
        // Make request to configured backend base
        const url = `${API_BASE.replace(/\/$/, '')}/api/nfc/card/${encodeURIComponent(tagId)}`;
        const res = await fetch(url, {
          headers: { 'Accept': 'application/json' },
          credentials: 'same-origin'
        });
        
        // Check content-type
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          throw new Error(`Server did not return JSON (content-type: ${contentType || 'none'})`);
        }
        
        const text = await res.text();
        let json;
        try {
          json = text ? JSON.parse(text) : null;
        } catch (parseError) {
          console.error('JSON parse error:', parseError);
          throw new Error('Invalid JSON response from server');
        }

        if (res.ok && json && json.success && json.data) {
          setCardData(json.data);
        } else {
          throw new Error(json?.message || json?.error || 'Card not found');
        }
      } catch (err) {
        console.error('API fetch failed, using fallback data:', err);
        // Fallback demo data
        setCardData({
          name: "Vrushang Desai",
          title: "Marketing Manager",
          company: "Bitgoro Media",
          email: "vrushang@bitgoro.com",
          phone: "+1 (555) 123-4567",
          website: "https://bitgoro.com",
          linkedin: "https://linkedin.com/in/vrushangdesai",
          telegram: "https://t.me/vrushangdesai",
          profileImage: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face"
        });
        setError('Using demo data (API unavailable)');
      } finally {
        setIsLoading(false);
      }
    };

    loadCardData();
  }, [tagId]);

  const handleSaveContact = async () => {
    if (!cardData) return;
    
    setContactSaved(true);
    
    const vCardData = `BEGIN:VCARD
VERSION:3.0
FN:${cardData.name || ""}
ORG:${cardData.company || ""}
TEL:${cardData.phone || ""}
EMAIL:${cardData.email || ""}
URL:${cardData.website || ""}
NOTE:${cardData.bio || ""}
END:VCARD`;

    const blob = new Blob([vCardData], { type: 'text/vcard' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${cardData.name || 'contact'}.vcf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);

    setTimeout(() => {
      setContactSaved(false);
    }, 2000);
  };

  const handleNFCSuccess = (result) => {
    setSaveStatus(`✅ NFC write successful! Tag ID: ${result.tagId || 'unknown'}`);
  };

  const handleNFCError = (error) => {
    setSaveStatus(`❌ NFC write failed: ${error}`);
  };

  const handleSocialAction = (type) => {
    if (!cardData) return;

    switch (type) {
      case 'phone':
        if (cardData.phone) window.open(`tel:${cardData.phone}`, '_self');
        break;
      case 'email':
        if (cardData.email) window.open(`mailto:${cardData.email}`, '_self');
        break;
      case 'linkedin':
        if (cardData.linkedin) window.open(cardData.linkedin, '_blank');
        break;
      case 'telegram':
        if (cardData.telegram) window.open(cardData.telegram, '_blank');
        break;
      case 'website':
        if (cardData.website) window.open(cardData.website, '_blank');
        break;
      default:
        break;
    }
  };

  if (isLoading) {
    return (
      <div className="page">
        <div className="loading">
          <div className="spinner"></div>
          <span>Loading contact...</span>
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
            align-items: center;
          }
          .loading {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 16px;
            color: #8E8E93;
          }
          .spinner {
            width: 32px;
            height: 32px;
            border: 3px solid rgba(255, 255, 255, 0.1);
            border-top: 3px solid #ffffff;
            border-radius: 50%;
            animation: spin 1s linear infinite;
          }
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  if (!cardData) {
    return (
      <div className="page">
        <div className="error">Error: No contact data available</div>
        <style jsx>{`
          .page {
            min-height: 100vh;
            background: #0f0f0f;
            color: #ffffff;
            font-family: -apple-system, BlinkMacSystemFont, sans-serif;
            padding: 20px;
            display: flex;
            justify-content: center;
            align-items: center;
          }
          .error {
            color: #ff6b6b;
            font-size: 16px;
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container">
        {/* Header */}
        <div className="header">
          <button 
            onClick={onNavigateBack || (() => window.history.back())}
            className="back-btn"
            aria-label="Back"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 12H5M12 19l-7-7 7-7"/>
            </svg>
          </button>
          <h1>Save Contact</h1>
          {tagId && <div className="tag-id">Tag: {tagId}</div>}
        </div>

        {/* Error Notice */}
        {error && (
          <div className="error-notice">{error}</div>
        )}

        {/* Profile Section */}
        <div className="profile-section">
          <div className="profile-image-container">
            <img 
              src={cardData.profileImage} 
              alt={cardData.name || 'Profile'} 
              className="profile-image"
              onError={(e) => { 
                e.target.src = 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face'; 
              }}
            />
          </div>

          <div className="profile-info">
            <h1 className="name">{cardData.name}</h1>
            <p className="title">{cardData.title}</p>
            <p className="company">{cardData.company}</p>
            {cardData.email && <p className="email">{cardData.email}</p>}
            {cardData.phone && <p className="phone">{cardData.phone}</p>}
          </div>
        </div>

        {/* Save Contact Button */}
        <div className="save-section">
          <button 
            className={`save-contact-btn ${contactSaved ? 'saved' : ''}`}
            onClick={handleSaveContact}
            disabled={contactSaved}
          >
            {contactSaved ? (
              <>
                <span className="check-icon">✓</span>
                Contact Saved!
              </>
            ) : (
              'Save Contact (.vcf)'
            )}
          </button>
        </div>

        {/* NFC Writing Section */}
        <div className="nfc-section">
          <h3 className="nfc-title">Write to Another NFC Tag</h3>
          <NFCWriter 
            cardData={cardData}
            onSuccess={handleNFCSuccess}
            onError={handleNFCError}
          />
          
          {saveStatus && (
            <div className={`status-message ${saveStatus.includes('✅') ? 'success' : 'error'}`}>
              {saveStatus}
            </div>
          )}
        </div>

        {/* Social Actions */}
        <div className="social-section">
          <div className="social-row-top">
            {cardData.phone && (
              <button className="social-btn" onClick={() => handleSocialAction('phone')}>
                <div className="social-icon phone-icon">
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M6.62 10.79c1.44 2.83 3.76 5.15 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>
                  </svg>
                </div>
                <span className="social-label">Call</span>
              </button>
            )}

            {cardData.email && (
              <button className="social-btn" onClick={() => handleSocialAction('email')}>
                <div className="social-icon email-icon">
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>
                  </svg>
                </div>
                <span className="social-label">Email</span>
              </button>
            )}

            {cardData.linkedin && (
              <button className="social-btn" onClick={() => handleSocialAction('linkedin')}>
                <div className="social-icon linkedin-icon">
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                  </svg>
                </div>
                <span className="social-label">LinkedIn</span>
              </button>
            )}
          </div>

          <div className="social-row-bottom">
            {cardData.telegram && (
              <button className="social-btn" onClick={() => handleSocialAction('telegram')}>
                <div className="social-icon telegram-icon">
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
                  </svg>
                </div>
                <span className="social-label">Telegram</span>
              </button>
            )}

            {cardData.website && (
              <button className="social-btn" onClick={() => handleSocialAction('website')}>
                <div className="social-icon website-icon">
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.94-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
                  </svg>
                </div>
                <span className="social-label">Website</span>
              </button>
            )}
          </div>
        </div>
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
          min-height: auto;
          display: flex;
          flex-direction: column;
        }

        .header {
          display: flex;
          align-items: flex-start;
          gap: 15px;
          margin-bottom: 20px;
          position: relative;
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
          transition: all 0.2s ease;
          flex-shrink: 0;
        }

        .back-btn:hover {
          background: #444;
        }

        .header h1 {
          font-size: 22px;
          font-weight: 600;
          margin: 0;
          flex: 1;
          text-align: center;
        }

        .tag-id {
          position: absolute;
          top: 100%;
          left: 55px;
          font-size: 12px;
          color: #ccc;
          margin-top: 5px;
        }

        .error-notice {
          background: #ffa500;
          color: #000;
          padding: 10px;
          border-radius: 8px;
          margin-bottom: 20px;
          font-size: 14px;
          text-align: center;
        }

        .profile-section {
          text-align: center;
          margin-bottom: 30px;
        }

        .profile-image {
          width: 120px;
          height: 120px;
          border-radius: 60px;
          object-fit: cover;
          margin-bottom: 20px;
          border: 3px solid #333;
        }

        .name {
          font-size: 24px;
          font-weight: 600;
          margin-bottom: 8px;
        }

        .title {
          font-size: 16px;
          color: #ccc;
          margin-bottom: 4px;
        }

        .company {
          font-size: 16px;
          color: #ccc;
          margin-bottom: 12px;
        }

        .email, .phone {
          font-size: 14px;
          color: #888;
          margin-bottom: 4px;
        }

        .save-section {
          margin-bottom: 25px;
        }

        .save-contact-btn {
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

        .save-contact-btn:hover:not(:disabled) {
          background: #f0f0f0;
        }

        .save-contact-btn:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }

        .save-contact-btn.saved {
          background: #34C759;
          color: white;
        }

        .check-icon {
          font-weight: bold;
        }

        .nfc-section {
          margin-bottom: 30px;
          text-align: center;
          padding: 20px 0;
          border-top: 1px solid #333;
        }

        .nfc-title {
          font-size: 16px;
          margin-bottom: 15px;
          color: #ccc;
        }

        .status-message {
          margin-top: 15px;
          padding: 12px;
          border-radius: 8px;
          font-size: 14px;
        }

        .status-message.success {
          background: #1a3a1a;
          color: #4CAF50;
        }

        .status-message.error {
          background: #3a1a1a;
          color: #ff6b6b;
        }

        .social-section {
          padding: 20px 10px 0;
          border-top: 1px solid #333;
        }

        .social-row-top {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 15px;
          margin-bottom: 15px;
        }

        .social-row-bottom {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 15px;
        }

        .social-btn {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          padding: 12px 8px;
          background: none;
          border: none;
          cursor: pointer;
          transition: all 0.2s ease;
          color: #ffffff;
          border-radius: 12px;
        }

        .social-btn:hover {
          background: #2a2a2a;
        }

        .social-icon {
          width: 50px;
          height: 50px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
        }

        .social-icon svg {
          width: 24px;
          height: 24px;
        }

        .phone-icon { background: #34C759; }
        .email-icon { background: #007AFF; }
        .linkedin-icon { background: #0077B5; }
        .telegram-icon { background: #0088CC; }
        .website-icon { background: #5AC8FA; }

        .social-label {
          font-size: 12px;
          color: #8E8E93;
        }

        @media (max-width: 480px) {
          .container {
            padding: 20px;
          }
          
          .profile-image {
            width: 100px;
            height: 100px;
          }
          
          .social-row-top,
          .social-row-bottom {
            gap: 10px;
          }
          
          .social-icon {
            width: 45px;
            height: 45px;
          }
        }
      `}</style>
    </div>
  );
}