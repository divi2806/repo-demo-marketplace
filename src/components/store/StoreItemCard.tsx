import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tag, Info, Clock, Zap, Coins, Award, Image, Package, Loader2, Gift } from "lucide-react";
import { StoreItem } from '@/types/store';
import { useWeb3 } from "@/contexts/PrivyWeb3Context";
import { toast } from "sonner";
import { purchaseStoreItem, getUserInventory, getUserActiveXpBoosts } from "@/services/storeService";
import PurchaseStoreItemDialog from '@/components/store/PurchaseStoreItemDialog';
import StoreItemDetailsDialog from '@/components/store/StoreItemDetailsDialog';
import MysteryBoxOpenDialog from '@/components/store/MysteryBoxOpenDialog';

interface StoreItemCardProps {
  item: StoreItem;
  onPurchase: () => void;
}

const StoreItemCard: React.FC<StoreItemCardProps> = ({ item, onPurchase }) => {
  const { user, tokenBalance } = useWeb3();
  const [purchaseModalOpen, setPurchaseModalOpen] = useState(false);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [openMysteryBoxModal, setOpenMysteryBoxModal] = useState(false);
  const [isPurchased, setIsPurchased] = useState(false);
  const [isActive, setIsActive] = useState(false); // For XP boosters, badges, avatars
  const [mysteryBoxes, setMysteryBoxes] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [boosterExpiryTime, setBoosterExpiryTime] = useState<string | null>(null);
  
  // Check if the user has purchased this item and if it's active
  useEffect(() => {
    const checkPurchaseStatus = async () => {
      if (!user?.id) return;
      
      // First check if the item is in the purchasedBy array
      const basicPurchaseCheck = item.purchasedBy?.includes(user.id);
      
      try {
        // For XP boosters, check if they are active
        if (item.effects.type === 'xp_boost') {
          const inventory = await getUserInventory(user.id);
          const activeBoosts = await getUserActiveXpBoosts(user.id);
          
          // Check if this specific booster is active
          const activeBoost = activeBoosts.find((boost: any) => boost.itemId === item.id);
          
          if (activeBoost) {
            setIsActive(true);
            setIsPurchased(true);
            setBoosterExpiryTime(activeBoost.expiresAt);
          } else {
            // If not active, it can be purchased again
            setIsActive(false);
            setIsPurchased(false);
          }
        } 
        // For avatars and badges, they can only be purchased once
        else if (item.effects.type === 'avatar' || item.effects.type === 'badge') {
          setIsPurchased(basicPurchaseCheck || false);
        }
        // Mystery boxes can be purchased multiple times
        else if (item.effects.type === 'mystery') {
          // We still show as purchased if they have any unopened boxes
          await checkMysteryBoxes();
        }
      } catch (e) {
        console.warn('Error checking purchase status', e);
        // Fallback to basic check
        setIsPurchased(basicPurchaseCheck || false);
      }
      
      // Check localStorage for purchased items as fallback
      try {
        const purchasedItems = JSON.parse(localStorage.getItem('purchased_items') || '[]');
        if (purchasedItems.includes(item.id) && item.effects.type !== 'xp_boost') {
          setIsPurchased(true);
        }
      } catch (e) {
        console.warn('Error checking localStorage for purchased items', e);
      }
    };
    
    checkPurchaseStatus();
  }, [user?.id, item.id, item.effects.type]);
  
  // Check if the item is a mystery box and if the user has unopened boxes
  const checkMysteryBoxes = async () => {
    if (item.effects.type === 'mystery' && user?.id) {
      setIsLoading(true);
      try {
        const inventory = await getUserInventory(user.id);
        const userMysteryBoxes = inventory.mysteryBoxes || [];
        
        // Find all unopened mystery boxes of this type
        const unopenedBoxes = userMysteryBoxes.filter(
          (box: any) => box.id === item.id && !box.isOpened
        );
        
        setMysteryBoxes(unopenedBoxes);
        setIsPurchased(unopenedBoxes.length > 0);
      } catch (error) {
        console.error("Error checking mystery boxes:", error);
      } finally {
        setIsLoading(false);
      }
    }
  };
  
  // Get the appropriate icon based on item category and type
  const getItemIcon = () => {
    switch (item.category) {
      case 'XP Boosters':
        return <Zap className="h-5 w-5 text-yellow-400" />;
      case 'Badges':
        return <Award className="h-5 w-5 text-purple-400" />;
      case 'Avatars':
        return <Image className="h-5 w-5 text-blue-400" />;
      case 'Mystery Boxes':
        return <Package className="h-5 w-5 text-pink-400" />;
      default:
        return <Tag className="h-5 w-5 text-brand-purple" />;
    }
  };
  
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

  // Handle successful purchase
  const handlePurchaseSuccess = () => {
    // For XP boosters, mark as active
    if (item.effects.type === 'xp_boost') {
      setIsActive(true);
      // Calculate expiry time
      const expiryDate = new Date();
      expiryDate.setHours(expiryDate.getHours() + (item.effects.duration || 0));
      setBoosterExpiryTime(expiryDate.toISOString());
    }
    
    setIsPurchased(true);
    onPurchase();
    
    // If it's a mystery box, check for unopened boxes
    if (item.effects.type === 'mystery') {
      checkMysteryBoxes();
    }
  };
  
  // Handle successful mystery box opening
  const handleMysteryBoxOpened = () => {
    // Refresh the mystery boxes list
    checkMysteryBoxes();
    onPurchase();
  };

  // Format time remaining for XP boosters
  const formatTimeRemaining = () => {
    if (!boosterExpiryTime) return null;
    
    const expiryDate = new Date(boosterExpiryTime);
    const now = new Date();
    const diffMs = expiryDate.getTime() - now.getTime();
    
    if (diffMs <= 0) return "Expired";
    
    const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${diffHrs}h ${diffMins}m remaining`;
  };
  
  return (
    <>
      <Card className="overflow-hidden transition-all hover:shadow-md h-full flex flex-col">
        <CardHeader className="p-4 pb-2">
          <div className="flex items-center gap-3">
            {item.category === 'Avatars' ? (
              <div className="h-12 w-12 rounded-full overflow-hidden bg-brand-dark-lighter flex-shrink-0 ring-2 ring-brand-purple/20">
                <img 
                  src={item.imageUrl} 
                  alt={item.name} 
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    // Fallback for any images that fail to load
                    const target = e.target as HTMLImageElement;
                    target.onerror = null;
                    target.src = `https://api.dicebear.com/6.x/avataaars/svg?seed=${item.name}`;
                  }}
                />
              </div>
            ) : (
              <div className="h-12 w-12 rounded-md overflow-hidden bg-brand-dark-lighter flex items-center justify-center flex-shrink-0">
                <img 
                  src={item.imageUrl} 
                  alt={item.name} 
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    // Fallback for any images that fail to load
                    const target = e.target as HTMLImageElement;
                    target.onerror = null;
                    target.src = `https://api.dicebear.com/6.x/shapes/svg?seed=${item.name}`;
                  }}
                />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-start">
                <CardTitle className="text-lg truncate pr-2">{item.name}</CardTitle>
                <Badge className={`ml-auto ${getRarityColor()} whitespace-nowrap`}>
                  {item.effects.rarity ? item.effects.rarity.charAt(0).toUpperCase() + item.effects.rarity.slice(1) : item.category}
                </Badge>
              </div>
              <CardDescription className="truncate">{item.description}</CardDescription>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="p-4 pt-2 flex-grow">
          <div className="mt-2 space-y-1">
            {item.effects.type === 'xp_boost' && (
              <div className="flex items-center text-xs text-gray-500">
                <Clock className="h-3 w-3 mr-1" />
                <span>Duration: {item.effects.duration} hours</span>
              </div>
            )}
            {item.effects.type === 'xp_boost' && (
              <div className="flex items-center text-xs text-gray-500">
                <Zap className="h-3 w-3 mr-1" />
                <span>Multiplier: {item.effects.value}x</span>
              </div>
            )}
            {item.effects.rarity && (
              <div className="flex items-center text-xs text-gray-500">
                <Award className="h-3 w-3 mr-1" />
                <span>Rarity: {item.effects.rarity.charAt(0).toUpperCase() + item.effects.rarity.slice(1)}</span>
              </div>
            )}
            
            {/* Show mystery box count if the user has unopened boxes */}
            {item.effects.type === 'mystery' && isPurchased && mysteryBoxes.length > 0 && (
              <div className="flex items-center text-xs text-green-500 font-medium mt-2">
                <Package className="h-3 w-3 mr-1" />
                <span>You have {mysteryBoxes.length} unopened {mysteryBoxes.length === 1 ? 'box' : 'boxes'}</span>
              </div>
            )}
            
            {/* Show time remaining for active XP boosters */}
            {item.effects.type === 'xp_boost' && isActive && boosterExpiryTime && (
              <div className="flex items-center text-xs text-green-500 font-medium mt-2">
                <Clock className="h-3 w-3 mr-1" />
                <span>{formatTimeRemaining()}</span>
              </div>
            )}
          </div>
          
          <div className="flex items-center justify-end mt-3">
            <div className="flex items-center">
              <Coins className="h-4 w-4 text-yellow-400 mr-1" />
              <span className="font-bold text-yellow-400">{item.price}</span>
              <span className="text-xs ml-1 text-gray-500">$LOKA</span>
            </div>
          </div>
        </CardContent>
        
        <CardFooter className="p-4 pt-0 flex gap-2 mt-auto">
          <Button
            variant="outline"
            className="w-1/2 border-brand-purple/30"
            onClick={() => setDetailsModalOpen(true)}
          >
            <Info className="h-4 w-4 mr-2" />
            Details
          </Button>
          
          {isPurchased ? (
            item.effects.type === 'mystery' && mysteryBoxes.length > 0 ? (
              <Button 
                className="w-1/2 purple-gradient"
                onClick={() => setOpenMysteryBoxModal(true)}
              >
                <Gift className="h-4 w-4 mr-2" />
                Open Box
              </Button>
            ) : item.effects.type === 'xp_boost' && isActive ? (
              <Button className="w-1/2 purple-gradient">
                Active
              </Button>
            ) : (
              <Button className="w-1/2 purple-gradient">
                Owned
              </Button>
            )
          ) : (
            <Button
              onClick={() => setPurchaseModalOpen(true)}
              className="w-1/2 purple-gradient"
              disabled={parseFloat(tokenBalance) < item.price}
            >
              <Coins className="h-4 w-4 mr-2" />
              Purchase
            </Button>
          )}
        </CardFooter>
      </Card>

      {/* Purchase Dialog */}
      <PurchaseStoreItemDialog
        open={purchaseModalOpen}
        onOpenChange={setPurchaseModalOpen}
        item={item}
        onSuccess={handlePurchaseSuccess}
      />

      {/* Details Dialog */}
      <StoreItemDetailsDialog
        item={item}
        open={detailsModalOpen}
        onOpenChange={setDetailsModalOpen}
      />
      
      {/* Mystery Box Open Dialog */}
      {mysteryBoxes.length > 0 && (
        <MysteryBoxOpenDialog
          open={openMysteryBoxModal}
          onOpenChange={setOpenMysteryBoxModal}
          mysteryBoxId={mysteryBoxes[0].id}
          mysteryBoxName={item.name}
          mysteryBoxRarity={item.effects.rarity || 'common'}
          onSuccess={handleMysteryBoxOpened}
        />
      )}
    </>
  );
};

export default StoreItemCard;