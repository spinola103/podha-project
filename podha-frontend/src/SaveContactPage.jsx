import React, { useState, useEffect } from 'react';
import NFCWriter from './NFCWriter';

export default function SaveContactPage({ onNavigateBack, tagId = "TAGABC" }) {
  const [cardData, setCardData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [contactSaved, setContactSaved] = useState(false);
  const [saveStatus, setSaveStatus] = useState('');

  useEffect(() => {
    const loadCardData = () => {
      try {
        // Simulate localStorage behavior with default data
        setCardData({
          name: "Vrushang Desai",
          title: "Marketing Manager",
          company: "Bitgoro Media",
          bio: "Leading Creative marketing agency.",
          phone: "+1 (555) 123-4567",
          email: "vrushang@bitgoro.com",
          website: "https://bitgoro.com",
          linkedin: "https://linkedin.com/in/vrushangdesai",
          telegram: "https://t.me/vrushangdesai",
          profileImage: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face"
        });
      } catch (error) {
        console.error('Error loading card data:', error);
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

  const handleNFCSuccess = (message) => {
    setSaveStatus(`✅ ${message}`);
  };

  const handleNFCError = (error) => {
    setSaveStatus(`❌ ${error}`);
  };

  const handleSocialAction = (type) => {
    if (!cardData) return;

    switch (type) {
      case 'phone':
        if (cardData.phone) {
          window.open(`tel:${cardData.phone}`, '_self');
        }
        break;
      case 'email':
        if (cardData.email) {
          window.open(`mailto:${cardData.email}`, '_self');
        }
        break;
      case 'linkedin':
        window.open(cardData.linkedin || 'https://linkedin.com/in/vrushangdesai', '_blank');
        break;
      case 'telegram':
        window.open(cardData.telegram || 'https://t.me/vrushangdesai', '_blank');
        break;
      case 'website':
        if (cardData.website) {
          window.open(cardData.website, '_blank');
        }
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
          <span>Loading...</span>
        </div>
        <style jsx>{getStyles()}</style>
      </div>
    );
  }

  if (!cardData) {
    return (
      <div className="page">
        <div className="error">Card data not found</div>
        <style jsx>{getStyles()}</style>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container">
        {/* Header */}
        <div className="header">
          <button 
            onClick={onNavigateBack}
            className="back-btn"
            aria-label="Back"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 12H5M12 19l-7-7 7-7"/>
            </svg>
          </button>
          <h1>Save Content</h1>
        </div>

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
            <p className="bio">{cardData.bio}</p>
          </div>
        </div>

        {/* NFC Writing Section */}
        <div className="nfc-section">
          <NFCWriter 
            cardData={cardData}
            onSuccess={handleNFCSuccess}
            onError={handleNFCError}
          />
          
          {saveStatus && (
            <div className="status-message">
              {saveStatus}
            </div>
          )}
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
              'Save Contact'
            )}
          </button>
        </div>

        {/* Instructions */}
        <div className="instructions">
          <h3>How to use:</h3>
          <ol>
            <li>Click "Write to NFC Tag"</li>
            <li>Allow NFC permissions when prompted</li>
            <li>Tap your NFC tag to the back of your phone</li>
            <li>Wait for confirmation message</li>
          </ol>
        </div>

        {/* Social Actions */}
        <div className="social-section">
          {/* Top Row - 3 buttons */}
          <div className="social-row-top">
            <button 
              className="social-btn"
              onClick={() => handleSocialAction('phone')}
            >
              <div className="social-icon phone-icon">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M6.62 10.79c1.44 2.83 3.76 5.15 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>
                </svg>
              </div>
              <span className="social-label">Number</span>
            </button>

            <button 
              className="social-btn"
              onClick={() => handleSocialAction('email')}
            >
              <div className="social-icon email-icon">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>
                </svg>
              </div>
              <span className="social-label">Email</span>
            </button>

            <button 
              className="social-btn"
              onClick={() => handleSocialAction('linkedin')}
            >
              <div className="social-icon linkedin-icon">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                </svg>
              </div>
              <span className="social-label">LinkedIn</span>
            </button>
          </div>

          {/* Bottom Row - 2 buttons */}
          <div className="social-row-bottom">
            <button 
              className="social-btn"
              onClick={() => handleSocialAction('telegram')}
            >
              <div className="social-icon telegram-icon">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
                </svg>
              </div>
              <span className="social-label">Telegram</span>
            </button>

            <button 
              className="social-btn"
              onClick={() => handleSocialAction('website')}
            >
              <div className="social-icon website-icon">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.94-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
                </svg>
              </div>
              <span className="social-label">Website</span>
            </button>
          </div>
        </div>
      </div>
      
      <style jsx>{getStyles()}</style>
    </div>
  );
}

function getStyles() {
  return `
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    .page {
      min-height: 100vh;
      background: #0f0f0f;
      color: #ffffff;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      padding: 20px;
      display: flex;
      justify-content: center;
      align-items: center;
      overflow-x: hidden;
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
      align-items: center;
      gap: 15px;
      margin-bottom: 30px;
      padding: 0;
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

    .header h1 {
      font-size: 20px;
      font-weight: 600;
      margin: 0 auto;
      text-align: center;
    }

    .back-btn:hover {
      background: #444;
    }

    .back-btn:active {
      transform: scale(0.95);
    }

    .profile-section {
      text-align: center;
      margin-bottom: 30px;
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 0;
    }

    .profile-image-container {
      margin-bottom: 32px;
    }

    .profile-image {
      width: 140px;
      height: 140px;
      border-radius: 50%;
      object-fit: cover;
      display: block;
    }

    .profile-info {
      margin-bottom: 40px;
    }

    .name {
      font-size: 32px;
      font-weight: 600;
      color: #ffffff;
      margin-bottom: 8px;
      line-height: 1.1;
    }

    .title {
      font-size: 18px;
      color: #ffffff;
      margin-bottom: 4px;
      font-weight: 400;
      opacity: 0.8;
    }

    .company {
      font-size: 18px;
      color: #ffffff;
      margin-bottom: 20px;
      font-weight: 400;
      opacity: 0.8;
    }

    .bio {
      font-size: 16px;
      color: #8E8E93;
      line-height: 1.4;
      max-width: 280px;
      margin: 0 auto;
    }

    /* NFC Section */
    .nfc-section {
      padding: 20px 0;
      text-align: center;
      margin-bottom: 20px;
    }

    .status-message {
      margin: 15px 0;
      padding: 12px;
      border-radius: 8px;
      background: #2a2a2a;
      color: #fff;
      font-size: 14px;
    }

    /* Save Section */
    .save-section {
      margin-bottom: 30px;
      padding: 0;
    }

    .save-contact-btn {
      width: 100%;
      padding: 18px;
      background: #ffffff;
      border: none;
      border-radius: 25px;
      color: #000000;
      font-size: 18px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-height: 56px;
    }

    .save-contact-btn:active {
      transform: scale(0.98);
      background: #f0f0f0;
    }

    .save-contact-btn:disabled {
      opacity: 0.8;
      cursor: not-allowed;
      transform: none;
    }

    .save-contact-btn.saved {
      background: #34C759;
      color: white;
    }

    .check-icon {
      font-size: 16px;
      font-weight: bold;
    }

    /* Instructions */
    .instructions {
      background: #2a2a2a;
      padding: 20px;
      border-radius: 12px;
      margin: 20px 0 30px;
      text-align: left;
    }

    .instructions h3 {
      margin-bottom: 12px;
      color: #fff;
      font-size: 16px;
    }

    .instructions ol {
      padding-left: 20px;
      color: #8E8E93;
      font-size: 14px;
      line-height: 1.5;
    }

    .instructions li {
      margin-bottom: 8px;
    }

    /* Social Section */
    .social-section {
      padding: 0 10px 20px;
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
      gap: 10px;
      padding: 16px 8px;
      background: none;
      border: none;
      cursor: pointer;
      transition: all 0.2s ease;
      color: #ffffff;
      border-radius: 12px;
    }

    .social-btn:active {
      transform: scale(0.95);
      background: #2a2a2a;
    }

    .social-icon {
      width: 56px;
      height: 56px;
      border-radius: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
    }

    .social-icon svg {
      width: 26px;
      height: 26px;
    }

    .phone-icon {
      background: #34C759;
    }

    .email-icon {
      background: #007AFF;
    }

    .linkedin-icon {
      background: #0077B5;
    }

    .telegram-icon {
      background: #0088CC;
    }

    .website-icon {
      background: #5AC8FA;
    }

    .social-label {
      font-size: 12px;
      color: #8E8E93;
      font-weight: 400;
    }

    .loading, .error {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      font-size: 16px;
      color: #8E8E93;
      gap: 16px;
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
      to {
        transform: rotate(360deg);
      }
    }

    @media (max-width: 400px) {
      .container {
        padding: 20px 15px;
      }
      
      .profile-image {
        width: 120px;
        height: 120px;
      }
      
      .name {
        font-size: 28px;
      }
      
      .social-row-top,
      .social-row-bottom {
        gap: 10px;
      }
      
      .social-icon {
        width: 50px;
        height: 50px;
      }
      
      .social-icon svg {
        width: 24px;
        height: 24px;
      }
      
      .instructions {
        padding: 15px;
        margin: 15px 0 20px;
      }
    }
  `;
}