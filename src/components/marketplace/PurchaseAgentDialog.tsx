import { useState, useEffect } from "react";
import { Loader2, Coins, Check, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { useWeb3 } from "@/contexts/PrivyWeb3Context";
import { Agent } from "@/types";
import { purchaseAgent } from "@/services/agentService";
import { saveUserActivity, saveUserTransaction } from "@/services/firebase";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import usePrivyTransactions from "@/hooks/usePrivyTransactions";

// Constants - Solana Admin Receiver Address
const RECEIVER_ADDRESS = 'EhFTWzaEXM9baSFSMM22cJiG8KjmsMLiFWi27DVc2Zq6';

interface PurchaseAgentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  agent: Agent;
  onSuccess?: () => void;
}

const PurchaseAgentDialog: React.FC<PurchaseAgentDialogProps> = ({
  open,
  onOpenChange,
  agent,
  onSuccess,
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPurchased, setIsPurchased] = useState(false);
  const [txHash, setTxHash] = useState(null);
  const { user, refreshUser, fetchTokenBalance, tokenBalance, address } = useWeb3();
  const { purchaseAgent: purchaseAgentTx, requestSolAirdrop, isReady } = usePrivyTransactions();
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
    if (!user || !user.address) return;
    
    setIsSubmitting(true);
    try {
      // Check if user has enough tokens
      const balanceNum = parseFloat(tokenBalance);
      if (balanceNum < agent.price) {
        toast.error("Insufficient funds", {
          description: "You don't have enough $LOKA tokens to purchase this agent.",
        });
        setIsSubmitting(false);
        return;
      }
      
      // Use the exact address from the user object without modifying case
      const userAddress = address;
      
      // Execute token transfer using real Privy transaction
      console.log("Sending tokens to receiver:", RECEIVER_ADDRESS); 
      const txResult = await purchaseAgentTx(RECEIVER_ADDRESS, agent.price);
      
      // Save transaction hash
      setTxHash(txResult.signature);
      
      // Check if tokens were actually deducted (for real transactions)
      const isDuplicate = txResult.signature.startsWith('DUPLICATE_TX_');
      const isSimulated = txResult.signature.startsWith('PRIVY_TX_');
      
      // Only proceed if it's a real transaction, duplicate, or simulated
      if (txResult.signature || isDuplicate || isSimulated) {
        // Save purchase to database
        await purchaseAgent(agent.id, user.id);
        
        // Save user activity
        await saveUserActivity({
          id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
          userId: user.id,
          type: "agent",
          title: `Purchased Agent: ${agent.name}`,
          description: `Acquired ${agent.agentType === 'ai' ? 'AI' : 'Human'} agent for ${agent.price} $TASK`,
          date: new Date().toISOString(),
          tokensEarned: 0,
          details: {
            agentId: agent.id,
            agentName: agent.name,
            agentType: agent.agentType,
            price: agent.price,
            isDuplicateTransaction: isDuplicate,
            isSimulatedTransaction: isSimulated
          }
        });
        
        // Save user transaction
        await saveUserTransaction({
          id: `tx-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
          userId: user.id,
          type: "spending",
          amount: agent.price,
          date: new Date().toISOString(),
          description: `Agent Purchase: ${agent.name}`,
          source: "Agent Purchase"
        });
        
        // Add user to agent's purchasedBy list (in local state)
        agent.purchasedBy = [...(agent.purchasedBy || []), userAddress];
        
        toast.success("Purchase successful!", {
          description: `You've successfully purchased ${agent.name}.`,
        });
        
        setIsPurchased(true);
        
        // Refresh user data to update token balance
        await refreshUser();
        
        // Call onSuccess callback if provided
        if (onSuccess) {
          onSuccess();
        }
      } else {
        // Transaction failed
        toast.error("Transaction may have failed", {
          description: "Please try again."
        });
      }
    } catch (error: any) {
      console.error("Error purchasing agent:", error);
      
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
      
      // Handle specific error cases
      if (error.message && error.message.includes("already been processed")) {
        try {
          // Check if the user already has the agent
          const alreadyPurchased = agent.purchasedBy?.includes(address);
          
          if (alreadyPurchased) {
            toast.success("You already own this agent", {
              description: "This agent is already in your collection."
            });
            setIsPurchased(true);
            return;
          }
          
          toast.info("Transaction processed, completing registration...");
          
          // Save purchase to database
          await purchaseAgent(agent.id, user.id);
          
          // Save user activity and transaction
          await saveUserActivity({
            id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
            userId: user.id,
            type: "agent",
            title: `Purchased Agent: ${agent.name}`,
            description: `Acquired ${agent.agentType === 'ai' ? 'AI' : 'Human'} agent for ${agent.price} $TASK`,
            date: new Date().toISOString(),
            tokensEarned: 0,
            details: {
              agentId: agent.id,
              agentName: agent.name,
              agentType: agent.agentType,
              price: agent.price,
              isDuplicateTransaction: true
            }
          });
          
          await saveUserTransaction({
            id: `tx-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
            userId: user.id,
            type: "spending",
            amount: agent.price,
            date: new Date().toISOString(),
            description: `Agent Purchase: ${agent.name}`,
            source: "Agent Purchase"
          });
          
          // Add user to agent's purchasedBy list (in local state)
          agent.purchasedBy = [...(agent.purchasedBy || []), address];
          
          toast.success("Purchase completed!", {
            description: `You've successfully purchased ${agent.name}.`,
          });
          
          setIsPurchased(true);
          
          // Refresh user data to update token balance
          await refreshUser();
          
          // Call onSuccess callback if provided
          if (onSuccess) {
            onSuccess();
          }
        } catch (innerError) {
          console.error("Error handling duplicate transaction:", innerError);
          toast.error("Failed to complete purchase", {
            description: "Please try again or contact support."
          });
        }
      } else {
        toast.error("Purchase failed", {
          description: error.message || "There was an error while processing your purchase. Please try again.",
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Get Solana explorer transaction URL
  const getExplorerUrl = (hash: string) => {
    return `https://explorer.solana.com/tx/${hash}?cluster=devnet`;
  };

  // Calculate new balance after purchase for display
  const newBalance = currentBalance - agent.price;

  return (
    <Dialog 
      open={open} 
      onOpenChange={(open) => {
        if (!isSubmitting) {
          onOpenChange(open);
          if (!open) {
            setIsPurchased(false);
            setTxHash(null);
          }
        }
      }}
    >
      <DialogContent className="sm:max-w-[425px]">
        {isPurchased ? (
          <>
            <DialogHeader>
              <DialogTitle className="text-center text-2xl font-bold text-green-600">
                <div className="flex items-center justify-center mb-2">
                  <Check className="h-8 w-8 mr-2" />
                  Purchase Successful!
                </div>
              </DialogTitle>
              <DialogDescription className="text-center text-lg">
                You now have access to <span className="font-bold">{agent.name}</span>. 
                You can access it from your dashboard or directly from the marketplace.
              </DialogDescription>
            </DialogHeader>
            
            <div className="my-6 p-4 bg-green-50 rounded-lg border border-green-200">
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold">Transaction Amount:</span>
                <span>{agent.price} $LOKA</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold">New Balance:</span>
                <span>{newBalance.toFixed(2)} $TASK</span>
              </div>
            </div>
            
            {txHash && (
              <a 
                href={getExplorerUrl(txHash)} 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 text-blue-600 hover:text-blue-800 transition-colors mb-4"
              >
                <ExternalLink size={16} />
                View transaction on Solana Explorer
              </a>
            )}
            
            <DialogFooter>
              <Button 
                onClick={() => {
                  onOpenChange(false);
                }}
                className="w-full bg-green-600 hover:bg-green-700"
              >
                Done
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Confirm Purchase</DialogTitle>
              <DialogDescription>
                You're about to purchase this AI agent using your $LOKA tokens.
              </DialogDescription>
            </DialogHeader>
            <div className="flex items-center gap-4 my-4">
              <Avatar className="h-12 w-12">
                <AvatarImage src={agent.imageUrl} alt={agent.name} />
                <AvatarFallback className="bg-brand-purple/20 text-brand-purple">
                  {agent.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h3 className="font-semibold text-lg">{agent.name}</h3>
                <p className="text-sm text-gray-500">by {agent.creatorName}</p>
              </div>
            </div>
            <div className="space-y-4 my-6">
              <div className="flex justify-between items-center">
                <span>Your balance:</span>
                <span className="font-semibold">{currentBalance.toFixed(2)} $LOKA</span>
              </div>
              <div className="flex justify-between items-center text-brand-purple">
                <span>Cost:</span>
                <span className="font-semibold">-{agent.price} $TASK</span>
              </div>
              <div className="h-px bg-gray-200 my-2" />
              <div className="flex justify-between items-center font-semibold">
                <span>Remaining balance:</span>
                <span>{newBalance.toFixed(2)} $TASK</span>
              </div>
            </div>
            <DialogFooter className="flex-col sm:flex-col gap-2">
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="border-brand-purple/30"
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                onClick={handlePurchase}
                className="purple-gradient"
                disabled={isSubmitting || currentBalance < agent.price}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : currentBalance < agent.price ? (
                  <>
                    <Coins className="mr-2 h-4 w-4" />
                    Insufficient Balance
                  </>
                ) : (
                  <>
                    <Coins className="mr-2 h-4 w-4" />
                    Confirm Purchase
                  </>
                )}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default PurchaseAgentDialog;
