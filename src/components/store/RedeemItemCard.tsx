import { useState } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tag, Info, Zap, Coins, GiftIcon, ExternalLink, ShoppingBag, Clock, Building, Check, ShoppingCart, Loader2 } from "lucide-react";
import { RedeemItem } from '@/types/store';
import { useWeb3 } from "@/contexts/PrivyWeb3Context";
import RedeemItemDialog from '@/components/store/RedeemItemDialog';
import RedeemItemDetailsDialog from '@/components/store/RedeemItemDetailsDialog';

interface RedeemItemCardProps {
  item: RedeemItem;
  onRedeem: () => void;
}

const RedeemItemCard: React.FC<RedeemItemCardProps> = ({ item, onRedeem }) => {
  const { user, tokenBalance } = useWeb3();
  const [redeemModalOpen, setRedeemModalOpen] = useState(false);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  
  const isOutOfStock = item.inventory <= 0;
  
  // Get the appropriate icon based on item category
  const getItemIcon = () => {
    switch (item.category) {
      case 'Gift Cards':
        return <GiftIcon className="h-5 w-5 text-green-400" />;
      case 'Memberships':
        return <Building className="h-5 w-5 text-blue-400" />;
      case 'Subscriptions':
        return <Zap className="h-5 w-5 text-purple-400" />;
      case 'Hardware':
        return <ShoppingBag className="h-5 w-5 text-red-400" />;
      default:
        return <GiftIcon className="h-5 w-5 text-brand-purple" />;
    }
  };
  
  // Get badge color based on category
  const getCategoryColor = () => {
    switch (item.category) {
      case 'Gift Cards':
        return "bg-green-500/10 text-green-500";
      case 'Memberships':
        return "bg-blue-500/10 text-blue-500";
      case 'Subscriptions':
        return "bg-purple-500/10 text-purple-500";
      case 'Hardware':
        return "bg-red-500/10 text-red-500";
      default:
        return "bg-gray-500/10 text-gray-500";
    }
  };
  
  return (
    <>
      <Card className="overflow-hidden transition-all hover:shadow-md">
        <CardHeader className="p-4 pb-2">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-md overflow-hidden bg-brand-purple/10 flex items-center justify-center">
              <img 
                src={item.imageUrl} 
                alt={item.name} 
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-start">
                <CardTitle className="text-lg truncate pr-2">{item.name}</CardTitle>
                <Badge className={`ml-auto ${getCategoryColor()} whitespace-nowrap`}>
                  {item.category}
                </Badge>
              </div>
              <CardDescription className="truncate">{item.description}</CardDescription>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="p-4 pt-2">
          <div className="mt-2 space-y-1">
            {item.details.provider && (
              <div className="flex items-center text-xs text-gray-500">
                <Building className="h-3 w-3 mr-1" />
                <span>Provider: {item.details.provider}</span>
              </div>
            )}
            {item.details.value && (
              <div className="flex items-center text-xs text-gray-500">
                <GiftIcon className="h-3 w-3 mr-1" />
                <span>Value: ${item.details.value}</span>
              </div>
            )}
            {item.details.duration && (
              <div className="flex items-center text-xs text-gray-500">
                <Clock className="h-3 w-3 mr-1" />
                <span>Duration: {item.details.duration} {item.details.duration === 1 ? 'month' : 'months'}</span>
              </div>
            )}
            <div className="flex items-center text-xs text-gray-500">
              <ShoppingCart className="h-3 w-3 mr-1" />
              <span>In Stock: {item.inventory}</span>
            </div>
          </div>
          
          <div className="flex items-center justify-end mt-3">
            <div className="flex items-center">
              <Coins className="h-4 w-4 text-yellow-400 mr-1" />
              <span className="font-bold text-yellow-400">{item.price}</span>
              <span className="text-xs ml-1 text-gray-500">$LOKA</span>
            </div>
          </div>
        </CardContent>
        
        <CardFooter className="p-4 pt-0 flex gap-2">
          <Button
            variant="outline"
            className="w-1/2 border-brand-purple/30"
            onClick={() => setDetailsModalOpen(true)}
          >
            <Info className="h-4 w-4 mr-2" />
            Details
          </Button>
          
          <Button
            onClick={() => setRedeemModalOpen(true)}
            className="w-1/2 purple-gradient"
            disabled={parseFloat(tokenBalance) < item.price || isOutOfStock}
          >
            <GiftIcon className="h-4 w-4 mr-2" />
            {isOutOfStock ? "Out of Stock" : "Redeem"}
          </Button>
        </CardFooter>
      </Card>

      {/* Redeem Dialog */}
      <RedeemItemDialog
        open={redeemModalOpen}
        onOpenChange={setRedeemModalOpen}
        item={item}
        onSuccess={onRedeem}
      />

      {/* Details Dialog */}
      <RedeemItemDetailsDialog
        item={item}
        open={detailsModalOpen}
        onOpenChange={setDetailsModalOpen}
      />
    </>
  );
};

export default RedeemItemCard; 
