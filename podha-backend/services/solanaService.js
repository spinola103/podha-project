// services/solanaService.js
const { Connection, PublicKey, LAMPORTS_PER_SOL } = require('@solana/web3.js');

class SolanaService {
  constructor() {
    this.connection = new Connection('https://api.mainnet-beta.solana.com');
    this.depositWallet = new PublicKey('YOUR_PODHA_DEPOSIT_WALLET_ADDRESS');
  }

  async verifyTransaction(transactionHash, userWallet) {
    try {
      const tx = await this.connection.getTransaction(transactionHash);
      
      if (!tx) return false;
      
      // Check if transaction is to your deposit wallet
      const transfer = tx.transaction.message.instructions.find(ix => 
        ix.programId.toString() === 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA' &&
        ix.accounts && ix.accounts.includes(this.depositWallet.toBase58())
      );
      
      return !!transfer;
    } catch (error) {
      console.error('Transaction verification error:', error);
      return false;
    }
  }
}

module.exports = SolanaService;