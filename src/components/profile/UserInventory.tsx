import { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, Award, Image, Zap, Clock, Check, Coins, Package, GiftIcon, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { useWeb3 } from "@/contexts/PrivyWeb3Context";
import { getUserInventory, applyBadge, applyAvatar } from "@/services/storeService";
import MysteryBoxOpenDialog from "../store/MysteryBoxOpenDialog";
import UserDetailsForm from "../store/UserDetailsForm";
import { doc, getDoc } from "firebase/firestore";
import { getFirestore } from "firebase/firestore";

interface UserInventoryProps {
  onRefresh?: () => void;
}

const db = getFirestore();

const UserInventory: React.FC<UserInventoryProps> = ({ onRefresh }) => {
  const { user } = useWeb3();
  const [isLoading, setIsLoading] = useState(true);
  const [inventory, setInventory] = useState<any>({
    badges: [],
    avatars: [],
    activeXpBoosts: [],
    mysteryBoxes: [],
    redeemedCodes: [],
    redeemItems: []
  });
  const [activeTab, setActiveTab] = useState("badges");
  const [selectedMysteryBox, setSelectedMysteryBox] = useState<any>(null);
  const [openMysteryBoxModal, setOpenMysteryBoxModal] = useState(false);
  const [selectedGiftCard, setSelectedGiftCard] = useState<any>(null);
  const [showDetailsForm, setShowDetailsForm] = useState(false);
  const [redemptions, setRedemptions] = useState<any[]>([]);

  // Get mystery box image based on rarity
  const getMysteryBoxImage = (rarity: string, boxId: string) => {
    const colors = rarity === 'legendary' 
      ? 'f39c12,e74c3c' 
      : rarity === 'rare' 
        ? '3498db,8e44ad' 
        : 'b8c1ec,eebbc3';
    
    return `https://api.dicebear.com/6.x/shapes/svg?seed=mystery-${rarity}-${boxId}&backgroundColor=${colors}&size=4&colorful=true`;
  };

  // Fetch user inventory
  useEffect(() => {
    const fetchInventory = async () => {
      if (!user?.id) return;
      
      setIsLoading(true);
      try {
        const userInventory = await getUserInventory(user.id);
        console.log("Fetched inventory:", userInventory);
        setInventory(userInventory);
        
        // Get user redemptions
        const userRedemptionsRef = doc(db, "userRedemptions", user.id);
        const userRedemptionsSnap = await getDoc(userRedemptionsRef);
        
        if (userRedemptionsSnap.exists()) {
          const data = userRedemptionsSnap.data();
          setRedemptions(data.redemptions || []);
        }
      } catch (error) {
        console.error("Error fetching user inventory:", error);
        toast.error("Failed to load inventory");
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchInventory();
  }, [user?.id]);

  // Apply a badge
  const handleApplyBadge = async (badgeId: string) => {
    if (!user?.id) return;
    
    try {
      const result = await applyBadge(user.id, badgeId);
      
      if (result.success) {
        toast.success("Badge applied successfully!");
        
        // Update the local inventory to reflect the change
        setInventory(prev => ({
          ...prev,
          badges: prev.badges.map((badge: any) => ({
            ...badge,
            isActive: badge.id === badgeId
          }))
        }));
        
        // Refresh user data if callback provided
        if (onRefresh) {
          onRefresh();
        }
      }
    } catch (error) {
      console.error("Error applying badge:", error);
      toast.error("Failed to apply badge");
    }
  };

  // Apply an avatar
  const handleApplyAvatar = async (avatarId: string) => {
    if (!user?.id) return;
    
    try {
      const result = await applyAvatar(user.id, avatarId);
      
      if (result.success) {
        toast.success("Avatar applied successfully!");
        
        // Update the local inventory to reflect the change
        setInventory(prev => ({
          ...prev,
          avatars: prev.avatars.map((avatar: any) => ({
            ...avatar,
            isActive: avatar.id === avatarId
          }))
        }));
        
        // Refresh user data if callback provided
        if (onRefresh) {
          onRefresh();
        }
      }
    } catch (error) {
      console.error("Error applying avatar:", error);
      toast.error("Failed to apply avatar");
    }
  };

  // Handle opening a mystery box
  const handleOpenMysteryBox = (mysteryBox: any) => {
    setSelectedMysteryBox(mysteryBox);
    setOpenMysteryBoxModal(true);
  };

  // Handle successful mystery box opening
  const handleMysteryBoxOpened = () => {
    // Refresh the inventory
    if (user?.id) {
      toast.success("Your inventory has been updated with the reward!", {
        description: "Check your badges, avatars, XP boosts or token balance."
      });
      
      getUserInventory(user.id).then(userInventory => {
        setInventory(userInventory);
        if (onRefresh) {
          onRefresh();
        }
      });
    }
  };
  
  // Handle providing details for a gift card
  const handleProvideDetails = (giftCard: any) => {
    // If no code is available, we need to generate a temporary one for the form
    if (!giftCard.code) {
      // Create a temporary object with the item ID and a placeholder code
      // The actual code will be generated on the server side
      setSelectedGiftCard({
        itemId: giftCard.itemId,
        code: `pending-${giftCard.itemId.substring(0, 8)}`
      });
    } else {
      setSelectedGiftCard(giftCard);
    }
    setShowDetailsForm(true);
  };
  
  // Check if user has already submitted details for a gift card
  const hasSubmittedDetails = (code: string) => {
    return redemptions.some(r => r.giftCardCode === code);
  };

  // Get rarity color class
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

  // Format time remaining for XP boosts
  const formatTimeRemaining = (expiresAt: string) => {
    const now = new Date();
    const expiry = new Date(expiresAt);
    const diff = expiry.getTime() - now.getTime();
    
    if (diff <= 0) return "Expired";
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${hours}h ${minutes}m remaining`;
  };
  
  // Mask the gift card code
  const maskGiftCardCode = (code: string) => {
    if (!code || code.length < 8) return "XXXX-XXXX-XXXX-XXXX";
    
    // Format as XXXX-XXXX-XXXX-XXXX
    return `${code.slice(0, 4)}-XXXX-XXXX-XXXX`;
  };

  return (
    <div className="glass-card rounded-lg p-6">
      <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
        <Package className="h-5 w-5 text-brand-purple" />
        Your Inventory
      </h2>
      
      {isLoading ? (
        <div className="flex justify-center items-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-brand-purple" />
        </div>
      ) : (
        <Tabs defaultValue={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid grid-cols-5 w-full mb-6">
            <TabsTrigger value="badges" className="flex items-center gap-1">
              <Award className="h-4 w-4" />
              <span className="hidden sm:inline">Badges</span>
              <span className="inline sm:hidden">🏆</span>
              <span className="text-xs bg-brand-dark-lighter rounded-full px-1.5">
                {inventory.badges?.length || 0}
              </span>
            </TabsTrigger>
            <TabsTrigger value="avatars" className="flex items-center gap-1">
              <Image className="h-4 w-4" />
              <span className="hidden sm:inline">Avatars</span>
              <span className="inline sm:hidden">🖼️</span>
              <span className="text-xs bg-brand-dark-lighter rounded-full px-1.5">
                {inventory.avatars?.length || 0}
              </span>
            </TabsTrigger>
            <TabsTrigger value="boosts" className="flex items-center gap-1">
              <Zap className="h-4 w-4" />
              <span className="hidden sm:inline">Boosts</span>
              <span className="inline sm:hidden">⚡</span>
              <span className="text-xs bg-brand-dark-lighter rounded-full px-1.5">
                {inventory.activeXpBoosts?.length || 0}
              </span>
            </TabsTrigger>
            <TabsTrigger value="mystery" className="flex items-center gap-1">
              <Package className="h-4 w-4" />
              <span className="hidden sm:inline">Mystery</span>
              <span className="inline sm:hidden">📦</span>
              <span className="text-xs bg-brand-dark-lighter rounded-full px-1.5">
                {inventory.mysteryBoxes?.filter((box: any) => !box.isOpened)?.length || 0}
              </span>
            </TabsTrigger>
            <TabsTrigger value="giftcards" className="flex items-center gap-1">
              <GiftIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Gift Cards</span>
              <span className="inline sm:hidden">🎁</span>
              <span className="text-xs bg-brand-dark-lighter rounded-full px-1.5">
                {inventory.redeemItems?.length || 0}
              </span>
            </TabsTrigger>
          </TabsList>
          
          {/* Badges Tab */}
          <TabsContent value="badges">
            {inventory.badges?.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {inventory.badges.map((badge: any) => (
                  <div 
                    key={badge.id} 
                    className={`bg-brand-dark-lighter/50 rounded-lg p-4 flex flex-col items-center ${
                      badge.isActive ? 'ring-2 ring-brand-purple' : ''
                    }`}
                  >
                    <div className="h-16 w-16 rounded-full overflow-hidden mb-3 bg-brand-dark-lighter">
                      <img 
                        src={badge.imageUrl} 
                        alt={badge.name} 
                        className="h-full w-full object-contain"
                      />
                    </div>
                    
                    <h3 className="font-medium text-center mb-1 line-clamp-1">{badge.name}</h3>
                    
                    <Badge className={`mb-3 ${getRarityColor(badge.rarity)}`}>
                      {badge.rarity.charAt(0).toUpperCase() + badge.rarity.slice(1)}
                    </Badge>
                    
                    <Button 
                      variant={badge.isActive ? "default" : "outline"}
                      size="sm"
                      className={badge.isActive ? "purple-gradient w-full" : "w-full"}
                      onClick={() => handleApplyBadge(badge.id)}
                      disabled={badge.isActive}
                    >
                      {badge.isActive ? (
                        <>
                          <Check className="h-4 w-4 mr-1" />
                          Active
                        </>
                      ) : "Apply"}
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-brand-dark-lighter/50 rounded-lg">
                <Award className="h-12 w-12 text-gray-500 mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No Badges Yet</h3>
                <p className="text-gray-400 max-w-md mx-auto">
                  Complete tasks and challenges to earn badges that showcase your achievements.
                </p>
              </div>
            )}
          </TabsContent>
          
          {/* Avatars Tab */}
          <TabsContent value="avatars">
            {inventory.avatars?.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {inventory.avatars.map((avatar: any) => (
                  <div 
                    key={avatar.id} 
                    className={`bg-brand-dark-lighter/50 rounded-lg p-4 flex flex-col items-center ${
                      avatar.isActive ? 'ring-2 ring-brand-purple' : ''
                    }`}
                  >
                    <div className="h-16 w-16 rounded-full overflow-hidden mb-3 bg-brand-dark-lighter">
                      <img 
                        src={avatar.imageUrl} 
                        alt={avatar.name} 
                        className="h-full w-full object-cover"
                      />
                    </div>
                    
                    <h3 className="font-medium text-center mb-1 line-clamp-1">{avatar.name}</h3>
                    
                    <Badge className={`mb-3 ${getRarityColor(avatar.rarity)}`}>
                      {avatar.rarity.charAt(0).toUpperCase() + avatar.rarity.slice(1)}
                    </Badge>
                    
                    <Button 
                      variant={avatar.isActive ? "default" : "outline"}
                      size="sm"
                      className={avatar.isActive ? "purple-gradient w-full" : "w-full"}
                      onClick={() => handleApplyAvatar(avatar.id)}
                      disabled={avatar.isActive}
                    >
                      {avatar.isActive ? (
                        <>
                          <Check className="h-4 w-4 mr-1" />
                          Active
                        </>
                      ) : "Apply"}
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-brand-dark-lighter/50 rounded-lg">
                <Image className="h-12 w-12 text-gray-500 mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No Avatars Yet</h3>
                <p className="text-gray-400 max-w-md mx-auto">
                  Purchase avatars from the store to customize your profile.
                </p>
              </div>
            )}
          </TabsContent>
          
          {/* XP Boosts Tab */}
          <TabsContent value="boosts">
            {inventory.activeXpBoosts?.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {inventory.activeXpBoosts.map((boost: any, index: number) => (
                  <div 
                    key={boost.itemId || `boost-${index}`} 
                    className="bg-brand-dark-lighter/50 rounded-lg p-4 flex flex-col"
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div className="h-12 w-12 rounded-full bg-yellow-500/10 flex items-center justify-center">
                        <Zap className="h-6 w-6 text-yellow-500" />
                      </div>
                      <div>
                        <h3 className="font-medium">{boost.multiplier}x XP Boost</h3>
                        <p className="text-xs text-gray-400">
                          {formatTimeRemaining(boost.expiresAt)}
                        </p>
                      </div>
                    </div>
                    
                    <div className="text-sm text-gray-400 mb-2">
                      All XP earned is multiplied by {boost.multiplier}x until expiry.
                    </div>
                    
                    <div className="mt-auto">
                      <div className="text-xs text-gray-500">
                        Activated on {new Date(boost.activatedAt || boost.expiresAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-brand-dark-lighter/50 rounded-lg">
                <Zap className="h-12 w-12 text-gray-500 mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No Active Boosts</h3>
                <p className="text-gray-400 max-w-md mx-auto">
                  Purchase XP boosts from the store to multiply your XP earnings.
                </p>
              </div>
            )}
          </TabsContent>
          
          {/* Mystery Boxes Tab */}
          <TabsContent value="mystery">
            {inventory.mysteryBoxes?.filter((box: any) => !box.isOpened)?.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {inventory.mysteryBoxes
                  .filter((box: any) => !box.isOpened)
                  .map((box: any, index: number) => (
                    <div 
                      key={box.id || `mystery-box-${index}`} 
                      className="bg-brand-dark-lighter/50 rounded-lg p-4 flex flex-col items-center"
                    >
                      <div className="h-16 w-16 mb-3">
                        <img 
                          src={getMysteryBoxImage(box.rarity, box.id || `box-${index}`)} 
                          alt={`${box.rarity} Mystery Box`} 
                          className="h-full w-full object-contain"
                        />
                      </div>
                      
                      <h3 className="font-medium text-center mb-1">Mystery Box</h3>
                      
                      <Badge className={`mb-3 ${getRarityColor(box.rarity)}`}>
                        {box.rarity.charAt(0).toUpperCase() + box.rarity.slice(1)}
                      </Badge>
                      
                      <Button 
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={() => handleOpenMysteryBox(box)}
                      >
                        Open Box
                      </Button>
                    </div>
                  ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-brand-dark-lighter/50 rounded-lg">
                <Package className="h-12 w-12 text-gray-500 mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No Mystery Boxes</h3>
                <p className="text-gray-400 max-w-md mx-auto">
                  Complete tasks and challenges to earn mystery boxes with random rewards.
                </p>
              </div>
            )}
          </TabsContent>
          
          {/* Gift Cards Tab */}
          <TabsContent value="giftcards">
            {inventory.redeemItems && inventory.redeemItems.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {inventory.redeemItems.map((itemId: string, index: number) => {
                  // Find the matching code in redeemedCodes if available
                  const codeData = inventory.redeemedCodes?.find((code: any) => code.itemId === itemId);
                  const submitted = codeData ? hasSubmittedDetails(codeData.code) : false;
                  const redemptionDetails = codeData ? redemptions.find(r => r.giftCardCode === codeData.code) : null;
                  
                  return (
                    <div 
                      key={itemId || `gift-card-${index}`} 
                      className="bg-brand-dark-lighter/50 rounded-lg p-4 flex flex-col"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-medium">Gift Card</h3>
                        <Badge className="bg-green-500/10 text-green-500">
                          Gift Card
                        </Badge>
                      </div>
                      
                      <div className="mb-3">
                        <p className="text-xs text-gray-400 mb-1">
                          Redeemed on {codeData ? new Date(codeData.redeemDate).toLocaleDateString() : new Date().toLocaleDateString()}
                        </p>
                        <div className="bg-brand-dark-lighter rounded-lg p-2">
                          <p className="text-xs text-gray-400 mb-1">Gift Card Code:</p>
                          <div className="font-mono text-lg font-bold bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent">
                            {codeData ? maskGiftCardCode(codeData.code) : "XXXX-XXXX-XXXX-XXXX"}
                          </div>
                        </div>
                      </div>
                      
                      {submitted ? (
                        <div className="mt-auto">
                          <div className="flex items-center justify-center gap-2 bg-green-500/10 text-green-500 p-2 rounded-lg">
                            <CheckCircle className="h-4 w-4" />
                            <span className="text-sm">Details Submitted</span>
                          </div>
                          <p className="text-xs text-center text-gray-400 mt-2">
                            Gift card will be sent to {redemptionDetails?.email || "your email"}
                          </p>
                        </div>
                      ) : (
                        <Button 
                          variant="default"
                          size="sm"
                          className="w-full mt-auto"
                          onClick={() => handleProvideDetails(codeData || { itemId, code: "" })}
                        >
                          Provide Details to Receive Code
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12 bg-brand-dark-lighter/50 rounded-lg">
                <GiftIcon className="h-12 w-12 text-gray-500 mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No Gift Cards</h3>
                <p className="text-gray-400 max-w-md mx-auto">
                  Redeem gift cards from the store to see them here.
                </p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      )}
      
      {/* Mystery Box Dialog */}
      {selectedMysteryBox && (
        <MysteryBoxOpenDialog
          open={openMysteryBoxModal}
          onOpenChange={setOpenMysteryBoxModal}
          mysteryBoxId={selectedMysteryBox.id}
          mysteryBoxName={`${selectedMysteryBox.rarity.charAt(0).toUpperCase() + selectedMysteryBox.rarity.slice(1)} Mystery Box`}
          mysteryBoxRarity={selectedMysteryBox.rarity}
          onSuccess={handleMysteryBoxOpened}
        />
      )}
      
      {/* User Details Form */}
      {selectedGiftCard && (
        <UserDetailsForm
          open={showDetailsForm}
          onOpenChange={setShowDetailsForm}
          itemName="Gift Card"
          itemId={selectedGiftCard.itemId || "gift-card"}
          giftCardCode={selectedGiftCard.code}
          onSuccess={() => {
            setShowDetailsForm(false);
            // Refresh data
            if (user?.id) {
              getUserInventory(user.id).then(userInventory => {
                setInventory(userInventory);
                
                // Refresh redemptions
                const userRedemptionsRef = doc(db, "userRedemptions", user.id);
                getDoc(userRedemptionsRef).then(snap => {
                  if (snap.exists()) {
                    const data = snap.data();
                    setRedemptions(data.redemptions || []);
                  }
                });
                
                if (onRefresh) {
                  onRefresh();
                }
              });
            }
          }}
        />
      )}
    </div>
  );
};

export default UserInventory; 