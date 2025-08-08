import React, { useState, useEffect } from "react";
import { GiftIcon, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import UserDetailsForm from "./UserDetailsForm";

interface GiftCardPopupProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemName: string;
  itemId: string;
  giftCardCode: string;
}

const GiftCardPopup: React.FC<GiftCardPopupProps> = ({
  open,
  onOpenChange,
  itemName,
  itemId,
  giftCardCode,
}) => {
  const [showDetailsForm, setShowDetailsForm] = useState(false);
  const [detailsSubmitted, setDetailsSubmitted] = useState(false);

  // Automatically show the details form after a short delay
  useEffect(() => {
    if (open && !detailsSubmitted) {
      const timer = setTimeout(() => {
        setShowDetailsForm(true);
      }, 1500);
      
      return () => clearTimeout(timer);
    }
  }, [open, detailsSubmitted]);

  // Format the gift card code with dashes for better readability
  const formatGiftCardCode = (code: string): string => {
    if (code.length !== 16) return code;
    
    // Format as XXXX-XXXX-XXXX-XXXX with only first 4 digits visible
    return `${code.slice(0, 4)}-XXXX-XXXX-XXXX`;
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(giftCardCode);
    toast.success("Gift card code copied to clipboard");
  };

  const handleDetailsSubmitted = () => {
    setDetailsSubmitted(true);
    setShowDetailsForm(false);
  };

  return (
    <>
      <Dialog open={open && !showDetailsForm} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md bg-brand-dark-darker border-brand-purple/20 p-4">
          <DialogHeader className="pb-2">
            <DialogTitle className="text-lg flex items-center gap-2">
              <div className="flex items-center gap-2 text-yellow-500">
                <GiftIcon className="h-5 w-5" />
                {detailsSubmitted ? "Redemption Complete" : "Gift Card Ready"}
              </div>
            </DialogTitle>
            <DialogDescription className="text-gray-400 text-sm">
              {detailsSubmitted 
                ? "Your details have been submitted successfully." 
                : "You've successfully redeemed your gift card."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Success message with compact design */}
            <div className="bg-brand-dark-lighter border border-yellow-500/20 rounded-lg p-4">
              <div className="flex justify-center mb-3">
                <div className="bg-yellow-500/20 rounded-full p-2">
                  <Check className="h-6 w-6 text-yellow-500" />
                </div>
              </div>
              
              <h3 className="font-semibold text-center text-yellow-500 mb-2">
                {detailsSubmitted ? "Details Submitted Successfully" : "Gift Card Redeemed Successfully"}
              </h3>
              
              <div className="flex justify-center items-center gap-2 mb-3">
                <div className="bg-yellow-500/10 px-3 py-1 rounded-md">
                  <span className="font-mono font-bold text-yellow-500">
                    {formatGiftCardCode(giftCardCode)}
                  </span>
                </div>
              </div>
              
              {!detailsSubmitted && (
                <div className="flex justify-center">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="gap-2 border-yellow-500/20 hover:border-yellow-500/40" 
                    onClick={handleCopyCode}
                  >
                    <Copy className="h-4 w-4" />
                    Copy Code
                  </Button>
                </div>
              )}
            </div>
            
            {/* Next steps - compact info box */}
            {!detailsSubmitted && (
              <div className="p-3 bg-brand-dark-lighter rounded-lg text-sm">
                <h4 className="font-medium text-gray-300 mb-1">What's next?</h4>
                <p className="text-gray-400">
                  Please provide your email address so we can send you the gift card code and instructions.
                </p>
              </div>
            )}
            
            {detailsSubmitted && (
              <div className="p-3 bg-brand-dark-lighter rounded-lg text-sm">
                <h4 className="font-medium text-gray-300 mb-1">What's next?</h4>
                <p className="text-gray-400">
                  We'll send your gift card code to your email shortly. Please check your inbox.
                </p>
              </div>
            )}
            
            {/* Warning about code safety */}
            <div className="p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg text-xs">
              <p className="text-yellow-500">
                <strong>Important:</strong> This code will not be shown again. Please copy it now and store it in a safe place.
              </p>
            </div>
          </div>

          <DialogFooter>
            {!detailsSubmitted ? (
              <Button 
                onClick={() => setShowDetailsForm(true)}
                className="w-full bg-yellow-600 hover:bg-yellow-700 text-white"
              >
                Provide Details to Receive Code
              </Button>
            ) : (
              <Button 
                onClick={() => onOpenChange(false)}
                className="w-full"
              >
                Close
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* User Details Form */}
      <UserDetailsForm
        open={showDetailsForm}
        onOpenChange={setShowDetailsForm}
        itemName={itemName}
        itemId={itemId}
        giftCardCode={giftCardCode}
        onSuccess={handleDetailsSubmitted}
      />
    </>
  );
};

export default GiftCardPopup; 