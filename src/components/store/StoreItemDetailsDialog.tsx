import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StoreItem } from "@/types/store";
import { Award, Clock, Coins, Zap, Package, Image } from "lucide-react";

interface StoreItemDetailsDialogProps {
  item: StoreItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const StoreItemDetailsDialog: React.FC<StoreItemDetailsDialogProps> = ({
  item,
  open,
  onOpenChange,
}) => {
  // Get badge color based on item rarity
  const getRarityColor = () => {
    if (!item.effects.rarity) return "bg-gray-500/10 text-gray-500";
    
    switch (item.effects.rarity) {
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
  
  // Get the appropriate icon based on item type
  const getItemTypeIcon = () => {
    switch (item.effects.type) {
      case 'xp_boost':
        return <Zap className="h-5 w-5 text-yellow-400" />;
      case 'badge':
        return <Award className="h-5 w-5 text-purple-400" />;
      case 'avatar':
        return <Image className="h-5 w-5 text-blue-400" />;
      case 'mystery':
        return <Package className="h-5 w-5 text-pink-400" />;
      default:
        return null;
    }
  };
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl flex items-center gap-2">
            {getItemTypeIcon()}
            {item.name}
          </DialogTitle>
          <DialogDescription>
            {item.description}
          </DialogDescription>
        </DialogHeader>
        
        <div className="py-4 space-y-6">
          {/* Item Image */}
          <div className="w-full h-48 rounded-lg overflow-hidden bg-brand-purple/10 flex items-center justify-center">
            <img 
              src={item.imageUrl} 
              alt={item.name} 
              className="w-full h-full object-contain"
            />
          </div>
          
          {/* Item Details */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Category:</span>
              <Badge className={getRarityColor()}>
                {item.category}
              </Badge>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Price:</span>
              <div className="flex items-center">
                <Coins className="h-4 w-4 text-yellow-400 mr-1" />
                <span className="font-bold text-yellow-400">{item.price}</span>
                <span className="text-xs ml-1 text-gray-500">$LOKA</span>
              </div>
            </div>
            
            {item.effects.type === 'xp_boost' && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Boost Multiplier:</span>
                  <div className="flex items-center text-yellow-400">
                    <Zap className="h-4 w-4 mr-1" />
                    {item.effects.value}x
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Duration:</span>
                  <div className="flex items-center">
                    <Clock className="h-4 w-4 text-gray-400 mr-1" />
                    {item.effects.duration} hours
                  </div>
                </div>
              </>
            )}
            
            {item.effects.rarity && (
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Rarity:</span>
                <Badge className={getRarityColor()}>
                  {item.effects.rarity.charAt(0).toUpperCase() + item.effects.rarity.slice(1)}
                </Badge>
              </div>
            )}
          </div>
          
          {/* Effects Description */}
          <div className="p-4 bg-brand-dark-lighter rounded-lg">
            <h3 className="font-medium mb-2 flex items-center gap-1">
              {getItemTypeIcon()}
              <span>Item Effects</span>
            </h3>
            
            <div className="text-sm text-gray-400">
              {item.effects.type === 'xp_boost' && (
                <p>
                  This boost will multiply all XP earned by {item.effects.value}x for {item.effects.duration} hours after purchase. Perfect for maximizing your progress!
                </p>
              )}
              
              {item.effects.type === 'badge' && (
                <p>
                  This badge will be displayed on your profile to showcase your achievements and status in the community.
                </p>
              )}
              
              {item.effects.type === 'avatar' && (
                <p>
                  This avatar will be available in your profile settings and can be set as your profile picture.
                </p>
              )}
              
              {item.effects.type === 'mystery' && (
                <p>
                  This mystery box contains a random item with {item.effects.rarity} rarity. It could be a badge, avatar, or XP booster. The box will be opened immediately after purchase.
                </p>
              )}
            </div>
          </div>
        </div>
        
        <Button onClick={() => onOpenChange(false)} className="w-full">
          Close
        </Button>
      </DialogContent>
    </Dialog>
  );
};

export default StoreItemDetailsDialog; 