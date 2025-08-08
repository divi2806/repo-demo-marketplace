import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RedeemItem } from "@/types/store";
import { Building, Clock, Coins, GiftIcon, ExternalLink, ShoppingBag, ShoppingCart } from "lucide-react";

interface RedeemItemDetailsDialogProps {
  item: RedeemItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const RedeemItemDetailsDialog: React.FC<RedeemItemDetailsDialogProps> = ({
  item,
  open,
  onOpenChange,
}) => {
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
  
  // Get the appropriate icon based on category
  const getCategoryIcon = () => {
    switch (item.category) {
      case 'Gift Cards':
        return <GiftIcon className="h-5 w-5 text-green-400" />;
      case 'Memberships':
        return <Building className="h-5 w-5 text-blue-400" />;
      case 'Subscriptions':
        return <Clock className="h-5 w-5 text-purple-400" />;
      case 'Hardware':
        return <ShoppingBag className="h-5 w-5 text-red-400" />;
      default:
        return <GiftIcon className="h-5 w-5 text-brand-purple" />;
    }
  };
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl flex items-center gap-2">
            {getCategoryIcon()}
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
              <Badge className={getCategoryColor()}>
                {item.category}
              </Badge>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Provider:</span>
              <span className="font-medium">{item.details.provider || "Various"}</span>
            </div>
            
            {item.details.value && (
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Value:</span>
                <span className="font-medium">${item.details.value}</span>
              </div>
            )}
            
            {item.details.duration && (
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Duration:</span>
                <span className="font-medium">{item.details.duration} {item.details.duration === 1 ? 'month' : 'months'}</span>
              </div>
            )}
            
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Price:</span>
              <div className="flex items-center">
                <Coins className="h-4 w-4 text-yellow-400 mr-1" />
                <span className="font-bold text-yellow-400">{item.price}</span>
                <span className="text-xs ml-1 text-gray-500">$LOKA</span>
              </div>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-gray-400">In Stock:</span>
              <div className="flex items-center">
                <ShoppingCart className="h-4 w-4 text-gray-400 mr-1" />
                <span className={`font-medium ${item.inventory <= 0 ? 'text-red-500' : 'text-gray-400'}`}>
                  {item.inventory} {item.inventory === 1 ? 'item' : 'items'}
                </span>
              </div>
            </div>
          </div>
          
          {/* Redemption Details */}
          {item.details.redemptionSteps && (
            <div className="p-4 bg-brand-dark-lighter rounded-lg">
              <h3 className="font-medium mb-2 flex items-center gap-1">
                {getCategoryIcon()}
                <span>Redemption Process</span>
              </h3>
              <p className="text-sm text-gray-400">
                {item.details.redemptionSteps}
              </p>
            </div>
          )}
          
          {/* Restrictions */}
          {item.details.restrictions && (
            <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
              <h3 className="font-medium text-yellow-500 mb-2">Restrictions</h3>
              <p className="text-sm text-gray-400">
                {item.details.restrictions}
              </p>
            </div>
          )}
          
          {/* Out of stock warning */}
          {item.inventory <= 0 && (
            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
              <h3 className="font-medium text-red-500 mb-2">Out of Stock</h3>
              <p className="text-sm text-gray-400">
                This item is currently out of stock. Please check back later.
              </p>
            </div>
          )}
        </div>
        
        <Button onClick={() => onOpenChange(false)} className="w-full">
          Close
        </Button>
      </DialogContent>
    </Dialog>
  );
};

export default RedeemItemDetailsDialog; 