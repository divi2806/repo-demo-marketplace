import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Coins, CalendarCheck, Clock, Zap, Award, Star } from "lucide-react";

interface DailyLoginDialogProps {
  tokenAmount: number;
  xpAmount: number;
  streak?: number;
  streakBonus?: number;
  txSignature?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const DailyLoginDialog: React.FC<DailyLoginDialogProps> = ({ 
  tokenAmount, 
  xpAmount, 
  streak = 1, 
  streakBonus = 0,
  txSignature, 
  open, 
  onOpenChange 
}) => {
  const [showConfetti, setShowConfetti] = useState(false);
  
  useEffect(() => {
    if (open) {
      setShowConfetti(true);
      
      // Trigger confetti animation
      const duration = 2 * 1000;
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
        
        // Blue/purple confetti for daily login
        confetti({
          ...defaults,
          particleCount,
          colors: ['#8B5CF6', '#A78BFA', '#DDD6FE'],
          origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
        });
        confetti({
          ...defaults,
          particleCount,
          colors: ['#8B5CF6', '#A78BFA', '#DDD6FE'],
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

  // Get streak message
  const getStreakMessage = () => {
    if (streak <= 1) return "First day of your journey!";
    if (streak === 7) return "🎉 One week streak achieved!";
    if (streak === 30) return "🏆 One month streak achieved!";
    if (streak % 7 === 0) return `🔥 ${streak / 7} week streak!`;
    return `You've logged in for ${streak} days in a row!`;
  };

  const hasStreakBonus = streakBonus > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-card border-brand-purple/20 max-w-md mx-auto">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl font-bold">
            Daily Login Bonus! 🎉
          </DialogTitle>
          <DialogDescription className="text-center text-gray-400">
            Thanks for coming back today!
          </DialogDescription>
        </DialogHeader>
        
        <div className="py-6 flex flex-col items-center">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-brand-purple/30 to-brand-purple-dark/30 flex items-center justify-center mb-4">
            <CalendarCheck className="h-12 w-12 text-brand-purple" />
          </div>
          
          <div className="flex items-center justify-center gap-4 mb-4">
            <div className="flex flex-col items-center">
              <div className="flex items-center gap-1 text-xl font-bold">
                <Coins className="h-5 w-5 text-yellow-400" />
                <span className="text-yellow-400">{tokenAmount}</span>
              </div>
              <span className="text-sm text-gray-300">$LOKA</span>
            </div>
            
            <div className="h-10 border-r border-gray-700"></div>
            
            <div className="flex flex-col items-center">
              <div className="flex items-center gap-1 text-xl font-bold">
                <Zap className="h-5 w-5 text-blue-400" />
                <span className="text-blue-400">{xpAmount}</span>
              </div>
              <span className="text-sm text-gray-300">XP</span>
            </div>
          </div>
          
          <div className="w-full max-w-xs mb-4">
            <div className="flex items-center mb-2">
              <Clock className="h-4 w-4 mr-2 text-brand-purple" />
              <p className="text-sm font-semibold text-brand-purple">Login Streak: {streak} days</p>
            </div>
            
            <div className="glass-card bg-brand-purple/10 rounded-lg p-4 text-center mb-3">
              <p className="text-gray-200">{getStreakMessage()}</p>
            </div>
            
            {hasStreakBonus && (
              <div className="glass-card bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 animate-pulse">
                <div className="flex items-center justify-center mb-1">
                  <Star className="h-4 w-4 mr-2 text-yellow-400" />
                  <p className="text-sm font-semibold text-yellow-400">Streak Bonus!</p>
                </div>
                <p className="text-center text-gray-200">
                  +{streakBonus} bonus tokens for your {streak}-day streak!
                </p>
              </div>
            )}
          </div>
          
          {txSignature && (
            <a 
              href={getExplorerUrl(txSignature)} 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center text-xs text-brand-purple mt-2 hover:underline"
            >
              View transaction on Solana Explorer
            </a>
          )}
        </div>
        
        <div className="flex justify-center">
          <Button 
            className="purple-gradient px-8" 
            onClick={() => onOpenChange(false)}
          >
            Continue
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DailyLoginDialog; 