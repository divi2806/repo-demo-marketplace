import React, { useState, useEffect } from "react";
import { Coins, Loader2, Check, ExternalLink, Zap } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useWeb3 } from "@/contexts/PrivyWeb3Context";
import usePrivyTransactions from "@/hooks/usePrivyTransactions";

// Constants - Admin Receiver Address (same as in other components)
const RECEIVER_ADDRESS = 'EhFTWzaEXM9baSFSMM22cJiG8KjmsMLiFWi27DVc2Zq6';
// Backend URL
const BACKEND_URL = 'https://taskfi-backend-333055764507.asia-south2.run.app';

// Token packages configuration
const TOKEN_PACKAGES = [
  { amount: 100, price: 0.02, popular: false },
  { amount: 500, price: 0.09, popular: false },
  { amount: 1000, price: 0.17, popular: true },
  { amount: 2000, price: 0.32, popular: false },
  { amount: 5000, price: 0.75, popular: false },
  { amount: 10000, price: 1.4, popular: false },
  { amount: 20000, price: 2.6, popular: false },
  { amount: 50000, price: 6.0, popular: false },
];

interface BuyTokensDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const BuyTokensDialog: React.FC<BuyTokensDialogProps> = ({
  open,
  onOpenChange,
}) => {
  const [selectedPackage, setSelectedPackage] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPurchased, setIsPurchased] = useState(false);
  const [txHash, setTxHash] = useState<string | null>(null);
  const { user, refreshUser, fetchTokenBalance, address } = useWeb3();
  const { transferSol, requestSolAirdrop, isReady } = usePrivyTransactions();
  const [requestingSolAirdrop, setRequestingSolAirdrop] = useState(false);

  // Reset state when dialog opens
  useEffect(() => {
    if (open) {
      setSelectedPackage(null);
      setIsPurchased(false);
      setTxHash(null);
    }
  }, [open]);

  const handlePurchase = async () => {
    if (!user || !address || selectedPackage === null) return;
    
    setIsSubmitting(true);
    try {
      const packageDetails = TOKEN_PACKAGES[selectedPackage];
      
      // Execute SOL transfer using Privy transaction
      const txResult = await transferSol(RECEIVER_ADDRESS, packageDetails.price);
      
      // Save transaction hash
      setTxHash(txResult.signature);
      
      // Call backend to mint tokens to the user's wallet
      const response = await fetch(`${BACKEND_URL}/api/tokens/purchase`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: user.id,
          userAddress: address,
          amount: packageDetails.amount,
          solAmount: packageDetails.price,
          txSignature: txResult.signature,
        }),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to mint tokens");
      }
      
      const responseData = await response.json();
      
      toast.success("Purchase successful!", {
        description: `You've successfully purchased ${packageDetails.amount} $LOKA tokens.`,
      });
      
      setIsPurchased(true);
      
      // Refresh user data to update token balance
      await refreshUser();
      await fetchTokenBalance();
      
    } catch (error: any) {
      console.error("Error purchasing tokens:", error);
      
      // Handle SOL gas fee issues specifically
      if (error.message?.includes('SOL balance') || error.message?.includes('transaction fees')) {
        toast.error("Insufficient SOL for transaction", {
          description: "You need more SOL to complete this purchase.",
          action: {
            label: "Get SOL Airdrop",
            onClick: async () => {
              setRequestingSolAirdrop(true);
              try {
                const success = await requestSolAirdrop();
                if (success) {
                  toast.success("SOL airdrop successful! You can now try purchasing again.");
                } else {
                  toast.error("SOL airdrop failed. Please try again later.");
                }
              } finally {
                setRequestingSolAirdrop(false);
              }
            }
          }
        });
        setIsSubmitting(false);
        return;
      }
      
      toast.error("Purchase failed", {
        description: error.message || "There was an error while processing your purchase. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getExplorerUrl = (hash: string) => {
    return `https://explorer.solana.com/tx/${hash}?cluster=devnet`;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-brand-dark-darker border-brand-purple/20 p-4 max-h-[90vh] overflow-hidden">
        <DialogHeader className="pb-2">
          <DialogTitle className="text-lg flex items-center gap-2">
            {isPurchased ? (
              <div className="flex items-center gap-2 text-green-400">
                <Check className="h-5 w-5" />
                Purchase Complete
              </div>
            ) : (
              <div className="flex items-center gap-2 text-brand-purple">
                <Coins className="h-5 w-5" />
                Buy $LOKA Tokens
              </div>
            )}
          </DialogTitle>
          {!isPurchased && (
            <DialogDescription className="text-gray-400 text-sm">
              Purchase $LOKA tokens using Solana. Select a package below.
            </DialogDescription>
          )}
        </DialogHeader>

        <div className={`${isPurchased ? 'py-2' : 'py-3'} overflow-y-auto max-h-[60vh] pr-1`}>
          {isPurchased ? (
            <div className="space-y-4">
              <div className="bg-brand-dark-lighter border border-brand-purple/20 rounded-lg p-4">
                <div className="flex justify-center mb-3">
                  <div className="bg-green-500/20 rounded-full p-2">
                    <Check className="h-6 w-6 text-green-400" />
                  </div>
                </div>
                
                <h3 className="font-semibold text-center text-green-400 mb-2">
                  Tokens Purchased Successfully
                </h3>
                
                <div className="flex justify-center items-center gap-2 mb-3">
                  <div className="bg-brand-purple/10 px-3 py-1 rounded-md">
                    <span className="text-xl font-bold text-brand-purple">
                      {TOKEN_PACKAGES[selectedPackage!].amount.toLocaleString()}
                    </span>
                    <span className="text-gray-400 text-sm ml-1">$LOKA tokens</span>
                  </div>
                </div>
                
                <div className="flex justify-center">
                  <div className="flex items-center gap-1.5 text-xs text-gray-400">
                    <Zap className="h-3.5 w-3.5 text-brand-purple" />
                    <span>Added to your wallet</span>
                  </div>
                </div>
              </div>
              
              {txHash && (
                <div className="bg-brand-dark-lighter border border-gray-800 rounded-lg p-3">
                  <h4 className="text-xs font-medium text-gray-400 mb-2 flex items-center gap-1.5">
                    <ExternalLink className="h-3.5 w-3.5 text-brand-purple" />
                    Transaction Details
                  </h4>
                  <a 
                    href={getExplorerUrl(txHash)} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="group flex items-center bg-brand-dark-darker border border-gray-800 rounded-lg p-2 hover:border-brand-purple/30 transition-all text-xs text-gray-400 font-mono truncate"
                  >
                    {txHash}
                  </a>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {TOKEN_PACKAGES.map((pkg, index) => (
                <div
                  key={index}
                  className={`relative rounded-lg border cursor-pointer transition-all ${
                    selectedPackage === index
                      ? "border-brand-purple bg-brand-purple/5"
                      : "border-gray-800 hover:border-brand-purple/30 bg-brand-dark-lighter"
                  }`}
                  onClick={() => setSelectedPackage(index)}
                >
                  {pkg.popular && (
                    <div className="absolute top-0 right-0">
                      <div className="bg-brand-purple text-white text-xs font-medium py-0.5 px-2 transform translate-x-1 -translate-y-0 rounded-sm">
                        POPULAR
                      </div>
                    </div>
                  )}
                  
                  <div className="p-3 flex flex-col items-center text-center">
                    <div className="text-lg font-bold text-brand-purple mb-1">
                      {pkg.amount.toLocaleString()}
                    </div>
                    <div className="text-xs text-gray-400 mb-2">$LOKA</div>
                    <div className="bg-brand-dark-darker rounded-md px-2 py-1 text-xs font-medium flex items-center gap-1">
                      <Coins className="h-3 w-3 text-brand-purple" />
                      <span>{pkg.price} SOL</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <DialogFooter className="pt-2">
          {isPurchased ? (
            <Button 
              onClick={() => onOpenChange(false)}
              className="w-full bg-brand-purple hover:bg-brand-purple/90 text-white"
            >
              Close
            </Button>
          ) : (
            <div className="flex gap-2 w-full">
              <Button 
                variant="outline" 
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
                className="flex-1 border-gray-800 hover:bg-brand-dark-lighter"
              >
                Cancel
              </Button>
              <Button 
                onClick={handlePurchase} 
                disabled={isSubmitting || selectedPackage === null || !isReady}
                className="flex-1 gap-1 bg-brand-purple hover:bg-brand-purple/90 text-white"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Processing
                  </>
                ) : requestingSolAirdrop ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Requesting SOL...
                  </>
                ) : (
                  <>
                    <Coins className="h-4 w-4" />
                    {selectedPackage !== null ? `Buy for ${TOKEN_PACKAGES[selectedPackage].price} SOL` : "Select a Package"}
                  </>
                )}
              </Button>
            </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default BuyTokensDialog; 