import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Copy, ExternalLink, Calendar, Clock, Coins } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface RentAgentSuccessModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  agentName: string;
  duration: string;
  totalCost: number;
  rentalCode: string;
  accessUrl: string;
  expiryDate: string;
}

const RentAgentSuccessModal: React.FC<RentAgentSuccessModalProps> = ({
  open,
  onOpenChange,
  agentName,
  duration,
  totalCost,
  rentalCode,
  accessUrl,
  expiryDate,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    await navigator.clipboard.writeText(rentalCode);
    setCopied(true);
    toast.success("Rental code copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleOpenUrl = () => {
    window.open(accessUrl, '_blank');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-500" />
            Rental Successful!
          </DialogTitle>
          <DialogDescription>
            You have successfully rented {agentName}
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Rental Details</CardTitle>
              <CardDescription>
                Your rental information and access details
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-gray-500" />
                  <div>
                    <p className="text-sm text-gray-500">Duration</p>
                    <p className="font-medium">{duration}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Coins className="h-4 w-4 text-yellow-500" />
                  <div>
                    <p className="text-sm text-gray-500">Total Cost</p>
                    <p className="font-medium">{totalCost} $LOKA</p>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-orange-500" />
                <div>
                  <p className="text-sm text-gray-500">Expires On</p>
                  <p className="font-medium">{new Date(expiryDate).toLocaleDateString()}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Access Information</CardTitle>
              <CardDescription>
                Use these details to access your rented agent
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-gray-500 mb-2">Rental Code</p>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="font-mono text-lg px-4 py-2">
                    {rentalCode}
                  </Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopyCode}
                    className="flex items-center gap-1"
                  >
                    <Copy className="h-3 w-3" />
                    {copied ? "Copied!" : "Copy"}
                  </Button>
                </div>
              </div>
              
              <div>
                <p className="text-sm text-gray-500 mb-2">Access URL</p>
                <div className="flex items-center gap-2">
                  <code className="bg-gray-800 text-gray-100 px-2 py-1 rounded text-sm flex-1 truncate">
                    {accessUrl}
                  </code>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleOpenUrl}
                    className="flex items-center gap-1"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Open
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-semibold text-blue-900 mb-2">How to Access Your Agent</h4>
            <ol className="text-sm text-blue-800 space-y-1">
              <li>1. Click the "Open" button above or visit the access URL</li>
              <li>2. Enter your 9-digit rental code: <strong>{rentalCode}</strong></li>
              <li>3. Your agent will be linked and ready to use!</li>
            </ol>
          </div>
        </div>
        
        <div className="flex justify-end pt-4">
          <Button onClick={() => onOpenChange(false)} className="purple-gradient">
            Got it!
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default RentAgentSuccessModal; 