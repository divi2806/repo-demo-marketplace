import { useState, useEffect } from "react";
import { Loader2, Coins, Check, ExternalLink, GiftIcon } from "lucide-react";
import { toast } from "sonner";
import { useWeb3 } from "@/contexts/PrivyWeb3Context";
import { RedeemItem } from "@/types/store";
import { redeemItem } from "@/services/storeService";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import usePrivyTransactions from "@/hooks/usePrivyTransactions";
import GiftCardPopup from "./GiftCardPopup";

// Constants - Solana Admin Receiver Address (use the same as in the marketplace)
const RECEIVER_ADDRESS = 'EhFTWzaEXM9baSFSMM22cJiG8KjmsMLiFWi27DVc2Zq6';

interface RedeemItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: RedeemItem;
  onSuccess?: () => void;
}

const RedeemItemDialog: React.FC<RedeemItemDialogProps> = ({
  open,
  onOpenChange,
  item,
  onSuccess,
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRedeemed, setIsRedeemed] = useState(false);
  const [txHash, setTxHash] = useState<string | null>(null);
  const { user, refreshUser, fetchTokenBalance, tokenBalance, address } = useWeb3();
  const { transferTokens, requestSolAirdrop, isReady } = usePrivyTransactions();
  const [currentBalance, setCurrentBalance] = useState(0);
  const [requestingSolAirdrop, setRequestingSolAirdrop] = useState(false);
  const [giftCardCode, setGiftCardCode] = useState<string>("");
  const [showGiftCardPopup, setShowGiftCardPopup] = useState(false);

  useEffect(() => {
    // Update local balance from context whenever tokenBalance changes
    setCurrentBalance(parseFloat(tokenBalance));
  }, [tokenBalance]);

  useEffect(() => {
    // Fetch token balance when dialog opens and user is available
    const fetchBalance = async () => {
      if (open && user?.address) {
        await fetchTokenBalance();
      }
    };
    
    fetchBalance();
  }, [open, user?.address, fetchTokenBalance]);

  const handleRedeem = async () => {
    if (!user || !user.id) return;
    
    setIsSubmitting(true);
    try {
      // Check if the item is in stock
      if (item.inventory <= 0) {
        toast.error("Out of stock", {
          description: "This item is currently out of stock.",
        });
        setIsSubmitting(false);
        return;
      }
      
      // Check if user has enough tokens
      const balanceNum = parseFloat(tokenBalance);
      if (balanceNum < item.price) {
        toast.error("Insufficient funds", {
          description: "You don't have enough $LOKA tokens to redeem this item.",
        });
        setIsSubmitting(false);
        return;
      }
      
      // Process the backend redeem record first to validate the item exists
      let redeemResult;
      try {
        redeemResult = await redeemItem(item.id, user.id);
        
        // Set the gift card code from the result
        if (redeemResult && redeemResult.giftCardCode) {
          setGiftCardCode(redeemResult.giftCardCode);
          console.log("Gift card code received:", redeemResult.giftCardCode);
        } else {
          console.warn("No gift card code received from redemption");
        }
      } catch (redeemError: any) {
        if (redeemError.message?.includes('not found')) {
          toast.error("Item not found", {
            description: "This item may have been removed or doesn't exist in the store. Please refresh the page.",
          });
          setIsSubmitting(false);
          return;
        }
        if (redeemError.message?.includes('out of stock')) {
          toast.error("Out of stock", {
            description: "This item is currently out of stock.",
          });
          setIsSubmitting(false);
          return;
        }
        throw redeemError;
      }
      
      // Execute token transfer using Privy transaction
      const txResult = await transferTokens(RECEIVER_ADDRESS, item.price);
      
      // Save transaction hash
      setTxHash(txResult.signature);
      
      toast.success("Redemption successful!", {
        description: `You've successfully redeemed ${item.name}.`,
      });
      
      setIsRedeemed(true);
      
      // Refresh user data to update token balance
      await refreshUser();
      
      // Show gift card popup after a short delay
      setTimeout(() => {
        setShowGiftCardPopup(true);
      }, 500);
      
      // Call onSuccess callback if provided
      if (onSuccess) {
        onSuccess();
      }
    } catch (error: any) {
      console.error("Error redeeming item:", error);
      
      // Handle SOL gas fee issues specifically
      if (error.message?.includes('SOL balance') || error.message?.includes('transaction fees')) {
        toast.error("Insufficient SOL for gas fees", {
          description: "You need SOL to pay for transaction fees on Solana.",
          action: {
            label: "Get SOL Airdrop",
            onClick: async () => {
              setRequestingSolAirdrop(true);
              try {
                const success = await requestSolAirdrop();
                if (success) {
                  toast.success("SOL airdrop successful! You can now try redeeming again.");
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
      
      toast.error("Redemption failed", {
        description: error.message || "There was an error while processing your redemption. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getExplorerUrl = (hash: string) => {
    return `https://explorer.solana.com/tx/${hash}?cluster=devnet`;
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl flex items-center gap-2">
              {isRedeemed ? (
                <>
                  <Check className="h-5 w-5 text-green-500" />
                  Redemption Complete
                </>
              ) : (
                <>
                  <GiftIcon className="h-5 w-5 text-brand-purple" />
                  Redeem Item
                </>
              )}
            </DialogTitle>
            {!isRedeemed && (
              <DialogDescription>
                You are about to redeem {item.name} for {item.price} $LOKA tokens.
              </DialogDescription>
            )}
          </DialogHeader>

          <div className="py-4">
            {isRedeemed ? (
              <div className="space-y-4">
                <div className="bg-brand-dark-lighter border border-brand-purple/20 rounded-lg p-4">
                  <div className="flex justify-center mb-3">
                    <div className="bg-green-500/20 rounded-full p-2">
                      <Check className="h-6 w-6 text-green-400" />
                    </div>
                  </div>
                  
                  <h3 className="font-semibold text-center text-green-400 mb-2">
                    Redemption Successful
                  </h3>
                  
                  <div className="flex justify-center items-center gap-2 mb-3">
                    <div className="bg-brand-purple/10 px-3 py-1 rounded-md">
                      <span className="text-xl font-bold text-brand-purple">
                        {item.price.toLocaleString()}
                      </span>
                      <span className="text-gray-400 text-sm ml-1">$LOKA tokens</span>
                    </div>
                  </div>
                  
                  <div className="flex justify-center">
                    <div className="flex items-center gap-1.5 text-xs text-gray-400">
                      <GiftIcon className="h-3.5 w-3.5 text-brand-purple" />
                      <span>Gift card added to your inventory</span>
                    </div>
                  </div>
                </div>
                
                {txHash && (
                  <div className="p-4 bg-brand-dark-lighter rounded-lg">
                    <h4 className="text-sm font-medium text-gray-400 mb-1">Transaction Details</h4>
                    <a 
                      href={getExplorerUrl(txHash)} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-xs text-brand-purple hover:underline flex items-center gap-1"
                    >
                      <span className="truncate">{txHash}</span>
                      <ExternalLink className="h-3 w-3 inline-block" />
                    </a>
                  </div>
                )}
                
                {!showGiftCardPopup && (
                  <div className="p-4 bg-brand-dark-lighter rounded-lg">
                    <h4 className="text-sm font-medium text-gray-400 mb-1">Your Gift Card</h4>
                    <p className="text-sm text-gray-500">
                      Your gift card code will appear in a moment. Please wait...
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between py-2 border-b border-gray-800">
                  <span className="text-gray-400">Item:</span>
                  <span className="font-medium">{item.name}</span>
                </div>
                
                <div className="flex items-center justify-between py-2 border-b border-gray-800">
                  <span className="text-gray-400">Provider:</span>
                  <span className="font-medium">{item.details.provider || "Various"}</span>
                </div>
                
                {item.details.value && (
                  <div className="flex items-center justify-between py-2 border-b border-gray-800">
                    <span className="text-gray-400">Value:</span>
                    <span className="font-medium">${item.details.value}</span>
                  </div>
                )}
                
                <div className="flex items-center justify-between py-2 border-b border-gray-800">
                  <span className="text-gray-400">Price:</span>
                  <span className="font-medium text-yellow-400 flex items-center">
                    <Coins className="h-4 w-4 mr-1" />
                    {item.price} $LOKA
                  </span>
                </div>
                
                <div className="flex items-center justify-between py-2 border-b border-gray-800">
                  <span className="text-gray-400">Your Balance:</span>
                  <span className={`font-medium ${parseFloat(tokenBalance) < item.price ? 'text-red-500' : 'text-green-500'} flex items-center`}>
                    <Coins className="h-4 w-4 mr-1" />
                    {tokenBalance} $LOKA
                  </span>
                </div>
                
                <div className="flex items-center justify-between py-2 border-b border-gray-800">
                  <span className="text-gray-400">Stock:</span>
                  <span className={`font-medium ${item.inventory <= 0 ? 'text-red-500' : 'text-green-500'}`}>
                    {item.inventory} {item.inventory === 1 ? 'item' : 'items'} left
                  </span>
                </div>
                
                {item.details.restrictions && (
                  <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                    <h4 className="text-sm font-medium text-yellow-500 mb-1">Restrictions</h4>
                    <p className="text-sm text-gray-500">
                      {item.details.restrictions}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          <DialogFooter>
            {isRedeemed ? (
              <Button onClick={() => onOpenChange(false)} className="w-full">
                Close
              </Button>
            ) : (
              <>
                <Button 
                  variant="outline" 
                  onClick={() => onOpenChange(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button 
                  onClick={handleRedeem} 
                  disabled={isSubmitting || parseFloat(tokenBalance) < item.price || item.inventory <= 0}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing
                    </>
                  ) : (
                    <>Redeem for {item.price} $LOKA</>
                  )}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Gift Card Popup */}
      {giftCardCode && (
        <GiftCardPopup
          open={showGiftCardPopup}
          onOpenChange={setShowGiftCardPopup}
          itemName={item.name}
          itemId={item.id}
          giftCardCode={giftCardCode}
        />
      )}
    </>
  );
};

export default RedeemItemDialog; 