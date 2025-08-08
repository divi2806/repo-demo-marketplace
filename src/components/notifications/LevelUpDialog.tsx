import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Sparkles, Award, Rocket, Star, Zap, Crown } from "lucide-react";

interface LevelUpDialogProps {
  level: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const LevelUpDialog: React.FC<LevelUpDialogProps> = ({ level, open, onOpenChange }) => {
  const [showConfetti, setShowConfetti] = useState(false);
  
  useEffect(() => {
    if (open) {
      setShowConfetti(true);
      
      // Enhanced confetti for milestone levels
      const isMilestone = [5, 10, 20, 50].includes(level);
      const duration = isMilestone ? 5 * 1000 : 3 * 1000; // Longer for milestones
      const animationEnd = Date.now() + duration;
      const defaults = { 
        startVelocity: isMilestone ? 45 : 30, 
        spread: 360, 
        ticks: isMilestone ? 80 : 60, 
        zIndex: 9999 
      };

      const randomInRange = (min: number, max: number) => {
        return Math.random() * (max - min) + min;
      };

      const interval = setInterval(() => {
        const timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
          return clearInterval(interval);
        }

        const particleCount = (isMilestone ? 75 : 50) * (timeLeft / duration);
        
        // Multiple confetti bursts for milestones
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
        });
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
        });
        
        if (isMilestone) {
          confetti({
            ...defaults,
            particleCount: particleCount / 2,
            origin: { x: 0.5, y: Math.random() - 0.1 }
          });
        }
      }, 250);
      
      return () => {
        clearInterval(interval);
      };
    }
  }, [open]);
  
  // Get stage name and appropriate icon based on level
  const getLevelInfo = () => {
    if (level >= 50) return { stage: "Galaxy", icon: <Crown className="h-12 w-12 text-purple-300" />, color: "purple" };
    if (level >= 20) return { stage: "Orbit", icon: <Zap className="h-12 w-12 text-blue-300" />, color: "blue" };
    if (level >= 10) return { stage: "Nova", icon: <Rocket className="h-12 w-12 text-orange-400" />, color: "orange" };
    if (level >= 5) return { stage: "Spark", icon: <Sparkles className="h-12 w-12 text-yellow-400" />, color: "yellow" };
    return { stage: "Ignition", icon: <Star className="h-12 w-12 text-green-400" />, color: "green" };
  };
  
  // Get level message based on level and stage
  const getLevelMessage = () => {
    const { stage } = getLevelInfo();
    
    if (level === 50) return `🌌 Welcome to the Galaxy stage! You're among the elite learners in the universe!`;
    if (level === 20) return `🚀 You've reached Orbit! Your knowledge is literally out of this world!`;
    if (level === 10) return `⭐ Nova achieved! Your learning power is exploding with potential!`;
    if (level === 5) return `✨ Spark ignited! You're building real momentum on your journey!`;
    
    if (level >= 50) return `Your galactic journey continues! Level ${level} mastery achieved.`;
    if (level >= 20) return `Orbital mechanics mastered! You're navigating the cosmos of knowledge.`;
    if (level >= 10) return `Nova energy sustained! Your stellar performance continues to shine.`;
    if (level >= 5) return `Spark burning bright! Your consistent growth is impressive.`;
    return `Great start on your learning adventure! Every expert was once a beginner.`;
  };
  
  // Get enhanced rewards based on level with special milestone bonuses
  const getLevelRewards = () => {
    const rewards = [];
    const { stage } = getLevelInfo();
    
    // Base token reward - fixed at 5 TASK tokens per level
    rewards.push(`5 $LOKA Tokens (real tokens transferred to your wallet)`);
    
    // Stage-based bonuses
    if (level >= 3) {
      rewards.push(`${level * 50} XP Bonus`);
    }
    
    // Milestone rewards
    if (level === 5) {
      rewards.push("🌟 Spark Badge Unlocked");
      rewards.push("Advanced Task Types");
    }
    
    if (level === 10) {
      rewards.push("🚀 Nova Badge Unlocked");
      rewards.push("Premium Content Access");
      rewards.push("Special Profile Flair");
    }
    
    if (level === 20) {
      rewards.push("🌌 Orbit Badge Unlocked");
      rewards.push("Exclusive Contest Access");
      rewards.push("Priority Support");
    }
    
    if (level === 50) {
      rewards.push("⭐ Galaxy Master Badge");
      rewards.push("Legendary Status");
      rewards.push("Beta Feature Access");
    }
    
    // Regular progression rewards
    if (level >= 7 && level < 10) rewards.push("Extended Task Timer");
    if (level >= 15 && level < 20) rewards.push("Quick Retry Feature");
    if (level >= 25 && level < 50) rewards.push("Advanced Analytics");
    
    return rewards;
  };

  const { stage, icon, color } = getLevelInfo();
  const isMajorMilestone = [5, 10, 20, 50].includes(level);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={`glass-card border-brand-purple/20 max-w-md mx-auto ${isMajorMilestone ? 'border-2 border-yellow-400/50' : ''}`}>
        <DialogHeader>
          <DialogTitle className={`text-center text-2xl font-bold ${isMajorMilestone ? 'text-yellow-400' : ''}`}>
            {isMajorMilestone ? `🎊 MILESTONE REACHED! 🎊` : 'Level Up! 🎉'}
          </DialogTitle>
        </DialogHeader>
        
        <div className="py-6 flex flex-col items-center">
          <div className={`w-24 h-24 rounded-full bg-gradient-to-br from-brand-purple/30 to-brand-purple-dark/30 flex items-center justify-center mb-4 ${isMajorMilestone ? 'animate-pulse border-2 border-yellow-400/50' : ''}`}>
            {icon}
          </div>
          
          <h3 className="text-xl font-bold text-center mb-2">
            Level {level} - {stage} Stage
          </h3>
          
          <p className="text-center text-gray-300 mb-4 text-sm">
            {getLevelMessage()}
          </p>
          
          <div className="space-y-2 w-full max-w-xs max-h-48 overflow-y-auto">
            <p className="text-sm font-semibold text-brand-purple mb-1">🎁 Rewards Unlocked:</p>
            {getLevelRewards().map((reward, index) => (
              <div key={index} className={`flex items-center p-2 rounded-md border ${
                reward.includes('Badge') || reward.includes('Bonus:') 
                  ? 'bg-yellow-400/10 border-yellow-400/30' 
                  : 'bg-brand-purple/10 border-brand-purple/20'
              }`}>
                <Award className={`h-4 w-4 mr-2 ${
                  reward.includes('Badge') || reward.includes('Bonus:') 
                    ? 'text-yellow-400' 
                    : 'text-brand-purple'
                }`} />
                <span className="text-sm">{reward}</span>
              </div>
            ))}
          </div>
        </div>
        
        <div className="flex justify-center">
          <Button 
            className={`px-8 ${isMajorMilestone ? 'bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600' : 'purple-gradient'}`}
            onClick={() => onOpenChange(false)}
          >
            {isMajorMilestone ? '🌟 Amazing!' : 'Continue'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default LevelUpDialog;
