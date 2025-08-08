import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Coins, Sparkles, ExternalLink } from "lucide-react";

interface AirdropDialogProps {
  amount: number;
  txSignature?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const AirdropDialog: React.FC<AirdropDialogProps> = ({ 
  amount, 
  txSignature, 
  open, 
  onOpenChange 
}) => {
  const [showConfetti, setShowConfetti] = useState(false);
  
  useEffect(() => {
    if (open) {
      setShowConfetti(true);
      
      // Trigger confetti animation
      const duration = 3 * 1000;
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 9999 };

      const randomInRange = (min: number, max: number) => {
        return Math.random() * (max - min) + min;
      };

      const interval = setInterval(() => {
        const timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
          return clearInterval(interval);
        }

        const particleCount = 50 * (timeLeft / duration);
        
        // Gold-colored confetti for tokens
        confetti({
          ...defaults,
          particleCount,
          colors: ['#FFD700', '#FFDF00', '#F0E68C'],
          origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
        });
        confetti({
          ...defaults,
          particleCount,
          colors: ['#FFD700', '#FFDF00', '#F0E68C'],
          origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
        });
      }, 250);
      
      return () => {
        clearInterval(interval);
      };
    }
  }, [open]);

  // Get Solana explorer transaction URL
  const getExplorerUrl = (hash: string) => {
    return `https://explorer.solana.com/tx/${hash}?cluster=devnet`;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-card border-brand-purple/20 max-w-md mx-auto">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl font-bold">
            Tokens Received! 🎉
          </DialogTitle>
          <DialogDescription className="text-center text-gray-400">
            Your welcome airdrop has been processed successfully
          </DialogDescription>
        </DialogHeader>
        
        <div className="py-6 flex flex-col items-center">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-yellow-500/30 to-yellow-600/30 flex items-center justify-center mb-4">
            <Coins className="h-12 w-12 text-yellow-400" />
          </div>
          
          <h3 className="text-xl font-bold text-center mb-2">
            <span className="text-yellow-400">{amount} $LOKA</span> Tokens
          </h3>
          
          <p className="text-center text-gray-300 mb-4">
            Welcome to LokaChaKra! You've received {amount} $LOKA tokens to start your journey.
          </p>
          
          <div className="space-y-2 w-full max-w-xs">
            <p className="text-sm font-semibold text-brand-purple mb-1">What you can do with $LOKA tokens:</p>
            
            <div className="flex items-center p-2 bg-brand-purple/10 rounded-md border border-brand-purple/20">
              <Sparkles className="h-4 w-4 mr-2 text-yellow-400" />
              <span>Join contests and competitions</span>
            </div>
            
            <div className="flex items-center p-2 bg-brand-purple/10 rounded-md border border-brand-purple/20">
              <Sparkles className="h-4 w-4 mr-2 text-yellow-400" />
              <span>Purchase AI agents from marketplace</span>
            </div>
            
            <div className="flex items-center p-2 bg-brand-purple/10 rounded-md border border-brand-purple/20">
              <Sparkles className="h-4 w-4 mr-2 text-yellow-400" />
              <span>Earn more by completing tasks</span>
            </div>
          </div>
          
          {txSignature && (
            <a 
              href={getExplorerUrl(txSignature)} 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center text-sm text-brand-purple mt-4 hover:underline"
            >
              <ExternalLink size={14} className="mr-1" />
              View transaction on Solana Explorer
            </a>
          )}
        </div>
        
        <div className="flex justify-center">
          <Button 
            className="purple-gradient px-8" 
            onClick={() => onOpenChange(false)}
          >
            Start Exploring
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AirdropDialog; 