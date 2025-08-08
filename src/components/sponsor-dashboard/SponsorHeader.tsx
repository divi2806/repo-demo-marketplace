import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus, Wallet } from "lucide-react";
import { Crown } from "lucide-react";
import BuyTokensDialog from "../tokens/BuyTokensDialog";

interface SponsorHeaderProps {
  onNewContestClick: () => void;
  username?: string;
  tokenBalance?: string;
  balanceLoading?: boolean;
}

const SponsorHeader = ({ 
  onNewContestClick,
  username,
  tokenBalance,
  balanceLoading
}: SponsorHeaderProps) => {
  const [buyTokensDialogOpen, setBuyTokensDialogOpen] = useState(false);

  return (
    <div className="max-w-5xl mx-auto px-4">
      {/* Hero section */}
      <div className="text-center mb-12">
        <div className="flex items-center justify-center gap-3 mb-2">
          <div className="relative">
            <span className="absolute inset-0 rounded-full bg-gradient-to-br from-yellow-300 to-amber-500 opacity-30 blur-sm"></span>
            <div className="relative bg-gradient-to-br from-yellow-300 to-amber-500 p-2 rounded-full flex items-center justify-center">
              <Crown className="h-5 w-5 text-white" />
            </div>
          </div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-brand-purple to-brand-purple-dark text-transparent bg-clip-text">
            Sponsor Dashboard
          </h1>
        </div>
        
        {username && (
          <div className="flex items-center justify-center gap-2 mb-4">
            <span className="text-xl text-gray-300">{username}</span>
            <div className="bg-gradient-to-r from-yellow-300 to-amber-500 rounded-full px-2 py-0.5 text-xs text-black font-medium flex items-center">
              <Crown className="h-3 w-3 mr-1" />
              Sponsor
            </div>
          </div>
        )}
        
        <p className="text-lg text-gray-400 max-w-2xl mx-auto mb-6">
          Create and manage contests, offer prizes, and engage with the LokaChaKra community.
        </p>
        
        {tokenBalance && (
          <div className="mt-4 inline-flex items-center bg-brand-purple/10 px-5 py-2.5 rounded-full shadow-sm border border-brand-purple/20">
            <Wallet className="h-4 w-4 text-brand-purple mr-2" />
            <span className="text-sm">
              {balanceLoading ? 
                <span className="animate-pulse">Loading balance...</span> : 
                <span className="flex items-center gap-1">
                  Balance: <strong className="text-brand-purple">{tokenBalance}</strong> $LOKA
                  <button
                    onClick={() => setBuyTokensDialogOpen(true)}
                    className="ml-1 flex items-center justify-center h-5 w-5 rounded-full bg-brand-purple/20 text-brand-purple hover:bg-brand-purple/30 transition-colors"
                    title="Buy TASK tokens"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </span>
              }
            </span>
          </div>
        )}
      </div>
      
      <div className="mb-8">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold bg-gradient-to-r from-brand-purple to-brand-purple-dark text-transparent bg-clip-text">
              My Contests
            </h2>
            <p className="text-gray-400 text-sm mt-1">
              Manage your sponsored challenges
            </p>
          </div>
          <Button 
            className="purple-gradient" 
            onClick={onNewContestClick}
            size="sm"
          >
            <Plus className="mr-2 h-4 w-4" />
            New Contest
          </Button>
        </div>
      </div>

      {/* Buy Tokens Dialog */}
      <BuyTokensDialog
        open={buyTokensDialogOpen}
        onOpenChange={setBuyTokensDialogOpen}
      />
    </div>
  );
};

export default SponsorHeader; 