import { useState, useEffect } from "react";
import { Loader2, Coins, Check, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { useWeb3 } from "@/contexts/PrivyWeb3Context";
import { StoreItem } from "@/types/store";
import { purchaseStoreItem } from "@/services/storeService";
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

// Constants - Solana Admin Receiver Address (use the same as in the marketplace)
const RECEIVER_ADDRESS = 'EhFTWzaEXM9baSFSMM22cJiG8KjmsMLiFWi27DVc2Zq6';

interface PurchaseStoreItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: StoreItem;
  onSuccess?: () => void;
}

const PurchaseStoreItemDialog: React.FC<PurchaseStoreItemDialogProps> = ({
  open,
  onOpenChange,
  item,
  onSuccess,
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPurchased, setIsPurchased] = useState(false);
  const [txHash, setTxHash] = useState<string | null>(null);
  const { user, refreshUser, fetchTokenBalance, tokenBalance, address } = useWeb3();
  const { transferTokens, requestSolAirdrop, isReady } = usePrivyTransactions();
  const [currentBalance, setCurrentBalance] = useState(0);
  const [requestingSolAirdrop, setRequestingSolAirdrop] = useState(false);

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

  const handlePurchase = async () => {
    if (!user || !user.id) return;
    
    setIsSubmitting(true);
    try {
      // Check if user has enough tokens
      const balanceNum = parseFloat(tokenBalance);
      if (balanceNum < item.price) {
        toast.error("Insufficient funds", {
          description: "You don't have enough $LOKA tokens to purchase this item.",
        });
        setIsSubmitting(false);
        return;
      }
      
      // Process the backend purchase record first to validate the item exists
      try {
        await purchaseStoreItem(item.id, user.id);
      } catch (purchaseError: any) {
        if (purchaseError.message?.includes('not found')) {
          toast.error("Item not found", {
            description: "This item may have been removed or doesn't exist in the store. Please refresh the page.",
          });
          setIsSubmitting(false);
          return;
        }
        throw purchaseError;
      }
      
      // Execute token transfer using Privy transaction
      const txResult = await transferTokens(RECEIVER_ADDRESS, item.price);
      
      // Save transaction hash
      setTxHash(txResult.signature);
      
      toast.success("Purchase successful!", {
        description: `You've successfully purchased ${item.name}.`,
      });
      
      setIsPurchased(true);
      
      // Refresh user data to update token balance
      await refreshUser();
      
      // Call onSuccess callback if provided
      if (onSuccess) {
        onSuccess();
      }
    } catch (error: any) {
      console.error("Error purchasing item:", error);
      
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
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl flex items-center gap-2">
            {isPurchased ? (
              <>
                <Check className="h-5 w-5 text-green-500" />
                Purchase Complete
              </>
            ) : (
              <>
                <Coins className="h-5 w-5 text-brand-purple" />
                Purchase Item
              </>
            )}
          </DialogTitle>
          {!isPurchased && (
            <DialogDescription>
              You are about to purchase {item.name} for {item.price} $LOKA tokens.
            </DialogDescription>
          )}
        </DialogHeader>

        <div className="py-4">
          {isPurchased ? (
            <div className="space-y-4">
              <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
                <h3 className="font-medium text-green-500 flex items-center gap-2">
                  <Check className="h-4 w-4" />
                  Item Purchased Successfully
                </h3>
                <p className="text-sm text-gray-500 mt-1">
                  {item.name} has been added to your inventory.
                </p>
              </div>
              
              {txHash && (
                <div className="p-4 bg-brand-dark-lighter rounded-lg">
                  <h4 className="text-sm font-medium text-gray-400 mb-1">Transaction Hash</h4>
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
              
              <div className="space-y-2">
                <h4 className="text-sm font-medium">What's next?</h4>
                {item.effects.type === 'xp_boost' && (
                  <p className="text-sm text-gray-500">
                    Your XP boost is now active and will last for {item.effects.duration} hours. All XP earned during this time will be multiplied by {item.effects.value}x.
                  </p>
                )}
                {item.effects.type === 'badge' && (
                  <p className="text-sm text-gray-500">
                    Your new badge is now available on your profile. Go to your profile page to see it!
                  </p>
                )}
                {item.effects.type === 'avatar' && (
                  <p className="text-sm text-gray-500">
                    Your new avatar is now available. Go to your profile settings to apply it!
                  </p>
                )}
                {item.effects.type === 'mystery' && (
                  <p className="text-sm text-gray-500">
                    Your mystery box will be opened immediately! Check your inventory to see what you got.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between py-2 border-b border-gray-800">
                <span className="text-gray-400">Item:</span>
                <span className="font-medium">{item.name}</span>
              </div>
              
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
              
              {item.effects.type === 'xp_boost' && (
                <div className="p-4 bg-brand-purple/10 border border-brand-purple/20 rounded-lg">
                  <h3 className="font-medium text-brand-purple">XP Boost Effects</h3>
                  <p className="text-sm text-gray-500 mt-1">
                    This boost will multiply all XP earned by {item.effects.value}x for {item.effects.duration} hours after purchase.
                  </p>
                </div>
              )}
              
              {item.effects.type === 'mystery' && (
                <div className="p-4 bg-pink-500/10 border border-pink-500/20 rounded-lg">
                  <h3 className="font-medium text-pink-500">Mystery Box Contents</h3>
                  <p className="text-sm text-gray-500 mt-1">
                    This box contains a random item with {item.effects.rarity} rarity. It will be opened immediately after purchase.
                  </p>
                </div>
              )}
              
              {parseFloat(tokenBalance) < item.price && (
                <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
                  <h3 className="font-medium text-red-500">Insufficient Funds</h3>
                  <p className="text-sm text-gray-500 mt-1">
                    You need {item.price - parseFloat(tokenBalance)} more $LOKA to purchase this item.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          {isPurchased ? (
            <Button onClick={() => onOpenChange(false)} className="w-full">
              Close
            </Button>
          ) : (
            <Button
              onClick={handlePurchase}
              className="w-full purple-gradient"
              disabled={isSubmitting || parseFloat(tokenBalance) < item.price || !isReady}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : requestingSolAirdrop ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Requesting SOL...
                </>
              ) : (
                <>
                  <Coins className="mr-2 h-4 w-4" />
                  Confirm Purchase
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default PurchaseStoreItemDialog; 