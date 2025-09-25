import React, { useState, useEffect } from "react";
import background from "./assets/background.png";
import cardSvg from "./assets/card.svg";

export default function CampaignPage({ progress = 0.1, onNavigateToEdit }) {
  const [walletAddress, setWalletAddress] = useState(null);
  const [hasDeposited, setHasDeposited] = useState(false);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [transactionHash, setTransactionHash] = useState("");

  const progressPct = Math.round(Math.max(0, Math.min(1, progress)) * 100);

  useEffect(() => {
    checkWalletConnection();
  }, []);

  const checkWalletConnection = async () => {
    if (window.solana && window.solana.isPhantom) {
      try {
        const response = await window.solana.connect();
        setWalletAddress(response.publicKey.toString());
        checkDepositStatus(response.publicKey.toString());
      } catch (err) {
        console.error("Wallet connection failed:", err);
      }
    }
  };

  const checkDepositStatus = async (address) => {
    try {
      const response = await fetch(`/api/check-deposit/${address}`);
      const data = await response.json();
      setHasDeposited(data.hasDeposited);
    } catch (error) {
      console.error('Error checking deposit status:', error);
    }
  };

  const connectWallet = async () => {
    if (window.solana) {
      try {
        const response = await window.solana.connect();
        setWalletAddress(response.publicKey.toString());
        checkDepositStatus(response.publicKey.toString());
      } catch (err) {
        console.error("Connection failed:", err);
      }
    } else {
      window.open('https://phantom.app/', '_blank');
    }
  };

  const handleDeposit = async () => {
    setShowDepositModal(true);
  };

  const verifyDeposit = async () => {
    if (!transactionHash.trim()) {
      alert("Please enter a transaction hash");
      return;
    }

    setIsVerifying(true);
    try {
      const response = await fetch('/api/verify-deposit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ walletAddress, transactionHash })
      });
      
      const data = await response.json();
      if (data.success) {
        setHasDeposited(true);
        setShowDepositModal(false);
        setTransactionHash("");
      } else {
        alert("Deposit verification failed: " + (data.error || "Unknown error"));
      }
    } catch (error) {
      console.error('Verification failed:', error);
      alert("Verification failed. Please try again.");
    } finally {
      setIsVerifying(false);
    }
  };

  const getButtonContent = () => {
    if (!walletAddress) {
      return {
        text: "CONNECT WALLET",
        onClick: connectWallet,
        icon: (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" stroke="currentColor" strokeWidth="2"/>
          </svg>
        )
      };
    }
    
    if (!hasDeposited) {
      return {
        text: "DEPOSIT $50",
        onClick: handleDeposit,
        icon: (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L12 22M12 22L5 15M12 22L19 15" stroke="currentColor" strokeWidth="2"/>
          </svg>
        )
      };
    }
    
    return {
      text: "CREATE NFC CARD",
      onClick: onNavigateToEdit,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path d="M9 18l6-6-6-6" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/>
        </svg>
      )
    };
  };

  const buttonContent = getButtonContent();

  return (
    <section className="campaign-hero">
      {/* Background */}
      <div
        className="campaign-bg"
        style={{ backgroundImage: `url(${background})` }}
      />

      <div className="campaign-content">
        {/* TOP - Card in center */}
        <div className="card-section">
          <div className="card-container">
            <img src={cardSvg} alt="NFC Card" className="card-svg" />
          </div>
        </div>

        {/* MIDDLE - Progress bar */}
        <div className="progress-section">
          <div className="progress-wrap">
            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="progress-label">{`${progressPct}k/100k`}</div>
          </div>
        </div>

        {/* BOTTOM - Text content */}
        <div className="text-section">
          <h1 className="title">Get your own NFC tap card.</h1>
          <p className="subtitle">
            Deposit <strong>$50</strong> in podha FIXED YIELD vault to unlock.
          </p>
          
          <button className="cta" onClick={buttonContent.onClick}>
            {buttonContent.text}
            {buttonContent.icon}
          </button>

          {/* Wallet status indicator */}
          {walletAddress && (
            <div className="wallet-status">
              <span className="wallet-info">
                👛 {walletAddress.slice(0, 8)}...{walletAddress.slice(-6)}
              </span>
              {hasDeposited && (
                <span className="deposit-status">✅ $50 Deposited</span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Deposit Modal */}
      {showDepositModal && (
        <div className="modal-overlay">
          <div className="modal">
            <button className="modal-close" onClick={() => setShowDepositModal(false)}>×</button>
            <h3>Deposit $50 USDC</h3>
            <p>Send exactly 50 USDC to your wallet address:</p>
            <div className="wallet-address-display">
              <code>{walletAddress}</code>
            </div>
            <p>After sending, enter the transaction hash below:</p>
            
            <input 
              type="text" 
              placeholder="Enter transaction hash" 
              className="transaction-input"
              value={transactionHash}
              onChange={(e) => setTransactionHash(e.target.value)}
            />
            
            <div className="modal-buttons">
              <button 
                onClick={verifyDeposit} 
                disabled={isVerifying}
                className="verify-btn"
              >
                {isVerifying ? (
                  <>
                    <div className="spinner"></div>
                    Verifying...
                  </>
                ) : (
                  "Verify Deposit"
                )}
              </button>
              <button 
                onClick={() => {
                  setShowDepositModal(false);
                  setTransactionHash("");
                }}
                className="cancel-btn"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .campaign-hero {
          position: relative;
          width: 100%;
          max-width: 900px;
          margin: 40px auto;
          border-radius: 24px;
          overflow: hidden;
          box-shadow: 0 25px 60px rgba(0,0,0,0.7);
          background: #0b0b0b;
          border: 1px solid rgba(255,255,255,0.1);
        }

        .campaign-bg {
          position: absolute;
          inset: 0;
          background-size: cover;
          background-position: center;
          filter: brightness(0.8) saturate(1.2);
        }

        .campaign-content {
          position: relative;
          z-index: 2;
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 60px 40px;
          gap: 0;
        }

        /* CARD SECTION - Top */
        .card-section {
          display: flex;
          justify-content: center;
          align-items: center;
          width: 100%;
          margin-bottom: 40px;
        }

        .card-container {
          position: relative;
          display: flex;
          justify-content: center;
          align-items: center;
          width: 100%;
          max-width: 400px;
        }

        .card-svg {
          width: 100%;
          max-width: 380px;
          height: auto;
          display: block;
          transform: rotate(-5deg);
          filter: drop-shadow(0 25px 50px rgba(0,0,0,0.8));
          background: transparent !important;
          animation: floatCard 3s ease-in-out infinite;
          border-radius: 20px;
        }

        @keyframes floatCard {
          0%, 100% {
            transform: rotate(-5deg) translateY(0px);
          }
          50% {
            transform: rotate(-5deg) translateY(-15px);
          }
        }

        /* PROGRESS SECTION - Middle */
        .progress-section {
          display: flex;
          justify-content: center;
          align-items: center;
          width: 100%;
          margin-bottom: 50px;
        }

        .progress-wrap {
          width: 100%;
          max-width: 400px;
          text-align: center;
        }

        .progress-bar {
          position: relative;
          height: 8px;
          background: rgba(255, 255, 255, 0.15);
          border-radius: 10px;
          overflow: hidden;
          margin-bottom: 15px;
        }

        .progress-fill {
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          background: linear-gradient(90deg, #ff6b35, #f7931e);
          border-radius: 10px;
          transition: width 0.8s ease;
          box-shadow: 0 0 20px rgba(255, 107, 53, 0.6);
        }

        .progress-label {
          font-weight: 600;
          font-size: 18px;
          color: #ff6b35;
          text-shadow: 0 0 12px rgba(255, 107, 53, 0.4);
        }

        /* TEXT SECTION - Bottom */
        .text-section {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          width: 100%;
          max-width: 500px;
        }

        .title {
          font-size: 36px;
          font-weight: 800;
          color: #fff;
          margin: 0 0 20px 0;
          text-shadow: 0 4px 8px rgba(0,0,0,0.6);
          line-height: 1.2;
          letter-spacing: -0.5px;
        }

        .subtitle {
          font-size: 18px;
          color: rgba(255,255,255,0.9);
          margin-bottom: 35px;
          line-height: 1.5;
        }

        .subtitle strong {
          color: #ff6b35;
          font-weight: 700;
        }

        .cta {
          display: inline-flex;
          align-items: center;
          gap: 12px;
          background: linear-gradient(135deg, #ff6b35 0%, #f7931e 100%);
          color: white;
          padding: 18px 40px;
          border-radius: 50px;
          font-weight: 700;
          font-size: 16px;
          border: none;
          box-shadow: 0 12px 25px rgba(255, 107, 53, 0.4);
          cursor: pointer;
          transition: all 0.3s ease;
          text-transform: uppercase;
          letter-spacing: 0.8px;
        }

        .cta:hover {
          transform: translateY(-3px);
          box-shadow: 0 18px 35px rgba(255, 107, 53, 0.6);
          background: linear-gradient(135deg, #f7931e 0%, #ff6b35 100%);
        }

        .cta:active {
          transform: translateY(-1px);
        }

        .wallet-status {
          margin-top: 15px;
          display: flex;
          flex-direction: column;
          gap: 5px;
          align-items: center;
        }

        .wallet-info {
          font-size: 14px;
          color: #ff6b35;
          background: rgba(255, 107, 53, 0.1);
          padding: 5px 10px;
          border-radius: 8px;
        }

        .deposit-status {
          font-size: 14px;
          color: #4CAF50;
          background: rgba(76, 175, 80, 0.1);
          padding: 5px 10px;
          border-radius: 8px;
        }

        /* Modal Styles */
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0,0,0,0.8);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: 20px;
        }

        .modal {
          background: #1a1a1a;
          padding: 30px;
          border-radius: 20px;
          border: 1px solid #333;
          max-width: 500px;
          width: 100%;
          position: relative;
        }

        .modal-close {
          position: absolute;
          top: 15px;
          right: 15px;
          background: none;
          border: none;
          color: #ccc;
          font-size: 24px;
          cursor: pointer;
          padding: 5px;
        }

        .modal h3 {
          color: #fff;
          margin-bottom: 15px;
          text-align: center;
        }

        .modal p {
          color: #ccc;
          margin-bottom: 10px;
          line-height: 1.4;
        }

        .wallet-address-display {
          background: #2a2a2a;
          padding: 12px;
          border-radius: 8px;
          margin: 15px 0;
          word-break: break-all;
          font-family: monospace;
          color: #ff6b35;
        }

        .transaction-input {
          width: 100%;
          padding: 12px;
          background: #2a2a2a;
          border: 1px solid #444;
          border-radius: 8px;
          color: #fff;
          font-size: 14px;
          margin: 10px 0 20px 0;
        }

        .transaction-input:focus {
          outline: none;
          border-color: #ff6b35;
        }

        .modal-buttons {
          display: flex;
          gap: 10px;
        }

        .verify-btn, .cancel-btn {
          flex: 1;
          padding: 12px;
          border: none;
          border-radius: 8px;
          font-weight: 600;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }

        .verify-btn {
          background: #ff6b35;
          color: white;
        }

        .verify-btn:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }

        .cancel-btn {
          background: #333;
          color: #ccc;
        }

        .spinner {
          width: 16px;
          height: 16px;
          border: 2px solid transparent;
          border-top: 2px solid white;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        /* Mobile Responsive */
        @media (max-width: 768px) {
          .campaign-hero {
            margin: 20px auto;
            border-radius: 20px;
            max-width: 95%;
          }

          .campaign-content {
            padding: 50px 30px;
          }

          .card-section {
            margin-bottom: 30px;
          }

          .card-svg {
            max-width: 320px;
          }

          .progress-section {
            margin-bottom: 40px;
          }

          .progress-wrap {
            max-width: 320px;
          }

          .title {
            font-size: 30px;
          }

          .subtitle {
            font-size: 16px;
            margin-bottom: 30px;
          }

          .modal {
            padding: 20px;
          }

          .modal-buttons {
            flex-direction: column;
          }
        }

        @media (max-width: 480px) {
          .campaign-content {
            padding: 40px 20px;
          }

          .card-section {
            margin-bottom: 25px;
          }

          .card-svg {
            max-width: 280px;
          }

          .progress-section {
            margin-bottom: 35px;
          }

          .progress-wrap {
            max-width: 280px;
          }

          .title {
            font-size: 26px;
          }

          .subtitle {
            font-size: 15px;
          }

          .cta {
            padding: 16px 32px;
            font-size: 14px;
          }

          .progress-label {
            font-size: 16px;
          }
        }

        /* Large screens */
        @media (min-width: 1200px) {
          .campaign-hero {
            max-width: 1000px;
          }
          
          .card-svg {
            max-width: 420px;
          }
          
          .progress-wrap {
            max-width: 450px;
          }
        }
      `}</style>
    </section>
  );
}