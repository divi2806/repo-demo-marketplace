import { useState } from "react";
import { Loader2, Gift, Check, Zap, Award, Image, Coins } from "lucide-react";
import { toast } from "sonner";
import { useWeb3 } from "@/contexts/PrivyWeb3Context";
import { openMysteryBox } from "@/services/storeService";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";

interface MysteryBoxOpenDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mysteryBoxId: string;
  mysteryBoxName: string;
  mysteryBoxRarity: string;
  onSuccess?: () => void;
}

const MysteryBoxOpenDialog: React.FC<MysteryBoxOpenDialogProps> = ({
  open,
  onOpenChange,
  mysteryBoxId,
  mysteryBoxName,
  mysteryBoxRarity,
  onSuccess,
}) => {
  const [isOpening, setIsOpening] = useState(false);
  const [isOpened, setIsOpened] = useState(false);
  const [reward, setReward] = useState<any>(null);
  const { user, refreshUser } = useWeb3();

  // Get mystery box image based on rarity
  const getMysteryBoxImage = (rarity: string) => {
    const colors = rarity === 'legendary' 
      ? 'f39c12,e74c3c' 
      : rarity === 'rare' 
        ? '3498db,8e44ad' 
        : 'b8c1ec,eebbc3';
    
    return `https://api.dicebear.com/6.x/shapes/svg?seed=mystery-${rarity}-${mysteryBoxId}&backgroundColor=${colors}&size=4&colorful=true`;
  };

  const handleOpen = async () => {
    if (!user || !user.id) return;
    
    setIsOpening(true);
    try {
      const result = await openMysteryBox(user.id, mysteryBoxId);
      
      // Simulate opening animation
      setTimeout(() => {
        setReward(result.reward);
        setIsOpened(true);
        setIsOpening(false);
        
        // Refresh user data to update token balance if tokens were awarded
        refreshUser();
        
        // Call onSuccess callback if provided
        if (onSuccess) {
          onSuccess();
        }
      }, 2000);
      
    } catch (error: any) {
      console.error("Error opening mystery box:", error);
      toast.error("Failed to open mystery box", {
        description: error.message || "There was an error while opening the mystery box. Please try again.",
      });
      setIsOpening(false);
    }
  };

  const getRewardIcon = () => {
    if (!reward) return null;
    
    switch (reward.type) {
      case 'xp_boost':
        return <Zap className="h-6 w-6 text-yellow-400" />;
      case 'badge':
        return <Award className="h-6 w-6 text-purple-400" />;
      case 'avatar':
        return <Image className="h-6 w-6 text-blue-400" />;
      case 'tokens':
        return <Coins className="h-6 w-6 text-yellow-400" />;
      default:
        return <Gift className="h-6 w-6 text-brand-purple" />;
    }
  };

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'common':
        return "bg-gray-500/10 text-gray-500";
      case 'rare':
        return "bg-blue-500/10 text-blue-500";
      case 'epic':
        return "bg-purple-500/10 text-purple-500";
      case 'legendary':
        return "bg-orange-500/10 text-orange-500";
      default:
        return "bg-gray-500/10 text-gray-500";
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl flex items-center gap-2">
            {isOpened ? (
              <>
                <Check className="h-5 w-5 text-green-500" />
                Mystery Box Opened!
              </>
            ) : (
              <>
                <Gift className="h-5 w-5 text-brand-purple" />
                Open Mystery Box
              </>
            )}
          </DialogTitle>
          {!isOpened && !isOpening && (
            <DialogDescription>
              You are about to open a {mysteryBoxRarity} mystery box. It contains a random reward!
            </DialogDescription>
          )}
        </DialogHeader>

        <div className="py-4">
          <AnimatePresence>
            {!isOpened && !isOpening && (
              <motion.div 
                initial={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center space-y-4"
              >
                <div className="w-32 h-32 rounded-lg overflow-hidden bg-brand-purple/10 flex items-center justify-center">
                  <img 
                    src={getMysteryBoxImage(mysteryBoxRarity)}
                    alt={mysteryBoxName} 
                    className="w-full h-full object-contain"
                  />
                </div>
                
                <div className="text-center">
                  <h3 className="font-medium text-lg">{mysteryBoxName}</h3>
                  <Badge className={`mt-1 ${getRarityColor(mysteryBoxRarity)}`}>
                    {mysteryBoxRarity.charAt(0).toUpperCase() + mysteryBoxRarity.slice(1)}
                  </Badge>
                </div>
                
                <div className="p-4 bg-brand-dark-lighter rounded-lg text-center">
                  <p className="text-sm text-gray-400">
                    This mystery box contains a random reward. The rarity of the box affects the quality of rewards you can receive.
                  </p>
                </div>
              </motion.div>
            )}
            
            {isOpening && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center space-y-6 py-8"
              >
                <div className="relative">
                  <motion.div 
                    animate={{ 
                      scale: [1, 1.1, 1],
                      rotate: [0, 5, -5, 0]
                    }}
                    transition={{ 
                      duration: 1.5,
                      repeat: Infinity,
                      ease: "easeInOut"
                    }}
                    className="w-32 h-32 rounded-lg overflow-hidden bg-brand-purple/10 flex items-center justify-center"
                  >
                    <img 
                      src={getMysteryBoxImage(mysteryBoxRarity)}
                      alt={mysteryBoxName} 
                      className="w-full h-full object-contain"
                    />
                  </motion.div>
                  
                  <motion.div 
                    animate={{ 
                      opacity: [0, 0.8, 0],
                      scale: [0.8, 1.5]
                    }}
                    transition={{ 
                      duration: 1,
                      repeat: Infinity,
                      ease: "easeOut"
                    }}
                    className="absolute inset-0 bg-brand-purple/20 rounded-lg"
                  />
                </div>
                
                <p className="text-center text-gray-400">
                  Opening your mystery box...
                </p>
              </motion.div>
            )}
            
            {isOpened && reward && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="flex flex-col items-center justify-center space-y-6"
              >
                <motion.div 
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  transition={{ 
                    type: "spring",
                    stiffness: 260,
                    damping: 20
                  }}
                  className="w-40 h-40 rounded-lg overflow-hidden bg-brand-dark-lighter flex items-center justify-center"
                >
                  <img 
                    src={reward.imageUrl} 
                    alt={reward.name} 
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      // Fallback for any images that fail to load
                      const target = e.target as HTMLImageElement;
                      target.onerror = null;
                      target.src = `https://api.dicebear.com/6.x/shapes/svg?seed=${reward.name}`;
                    }}
                  />
                </motion.div>
                
                <div className="text-center space-y-2">
                  <div className="flex items-center justify-center gap-2">
                    {getRewardIcon()}
                    <h3 className="font-medium text-lg">{reward.name}</h3>
                  </div>
                  
                  <Badge className={`${getRarityColor(reward.rarity)}`}>
                    {reward.rarity.charAt(0).toUpperCase() + reward.rarity.slice(1)}
                  </Badge>
                  
                  <div className="p-4 bg-brand-dark-lighter rounded-lg text-center mt-4">
                    {reward.type === 'xp_boost' && (
                      <p className="text-sm text-gray-400">
                        You received an XP booster that multiplies your XP earnings by {reward.value}x for {reward.duration} {reward.duration === 1 ? 'hour' : 'hours'}!
                      </p>
                    )}
                    
                    {reward.type === 'badge' && (
                      <p className="text-sm text-gray-400">
                        You received a new badge! Go to your profile to apply it.
                      </p>
                    )}
                    
                    {reward.type === 'avatar' && (
                      <p className="text-sm text-gray-400">
                        You received a new avatar! Go to your profile to apply it.
                      </p>
                    )}
                    
                    {reward.type === 'tokens' && (
                      <p className="text-sm text-gray-400">
                        You received {reward.value} $LOKA tokens! They have been added to your balance.
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <DialogFooter>
          {!isOpened ? (
            <Button
              onClick={handleOpen}
              className="w-full purple-gradient"
              disabled={isOpening}
            >
              {isOpening ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Opening...
                </>
              ) : (
                <>
                  <Gift className="mr-2 h-4 w-4" />
                  Open Mystery Box
                </>
              )}
            </Button>
          ) : (
            <Button onClick={() => onOpenChange(false)} className="w-full">
              Close
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default MysteryBoxOpenDialog; 