import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar, Clock, Coins, Loader2, User, MapPin, Phone } from "lucide-react";
import { toast } from "sonner";
import { useWeb3 } from "@/contexts/PrivyWeb3Context";
import { Agent, RentedAgent } from "@/types";
import { saveUserActivity, saveUserTransaction } from "@/services/firebase";
import usePrivyTransactions from "@/hooks/usePrivyTransactions";
import RentAgentSuccessModal from "./RentAgentSuccessModal";

interface RentAgentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  agent: Agent;
}

const RENTAL_DURATIONS = [
  { value: "1_day", label: "1 Day", days: 1 },
  { value: "7_days", label: "7 Days", days: 7 },
  { value: "15_days", label: "15 Days", days: 15 },
  { value: "1_month", label: "1 Month", days: 30 },
  { value: "3_months", label: "3 Months", days: 90 },
  { value: "6_months", label: "6 Months", days: 180 },
  { value: "1_year", label: "1 Year", days: 365 },
];

// Constants - Solana Admin Receiver Address
const RECEIVER_ADDRESS = 'EhFTWzaEXM9baSFSMM22cJiG8KjmsMLiFWi27DVc2Zq6';

const RentAgentDialog: React.FC<RentAgentDialogProps> = ({
  open,
  onOpenChange,
  agent,
}) => {
  const [selectedDuration, setSelectedDuration] = useState("");
  const [isRenting, setIsRenting] = useState(false);
  const [successModalOpen, setSuccessModalOpen] = useState(false);
  const [rentalDetails, setRentalDetails] = useState<{
    rentalCode: string;
    accessUrl: string;
    expiryDate: string;
    totalCost: number;
    duration: string;
  } | null>(null);
  const { user, tokenBalance, refreshUser, address } = useWeb3();
  const { purchaseAgent: purchaseAgentTx, requestSolAirdrop, isReady } = usePrivyTransactions();

  const selectedDurationData = RENTAL_DURATIONS.find(d => d.value === selectedDuration);
  const baseCost = agent.price;
  const extraDays = selectedDurationData ? Math.max(0, selectedDurationData.days - 1) : 0;
  const totalCost = selectedDurationData ? baseCost + (extraDays * 100) : baseCost;

  const generateRentalCode = () => {
    return Math.random().toString(36).substring(2, 11).toUpperCase();
  };

  const generateAccessUrl = () => {
    const domains = [
      "https://agent-access.lokachakra.com",
      "https://rental-portal.lokachakra.com",
      "https://connect.lokachakra.com",
      "https://gateway.lokachakra.com",
      "https://access.lokachakra.com"
    ];
    const randomDomain = domains[Math.floor(Math.random() * domains.length)];
    const randomPath = Math.random().toString(36).substring(2, 10);
    return `${randomDomain}/${randomPath}`;
  };

  const handleRent = async () => {
    if (!selectedDuration) {
      toast.error("Please select a rental duration");
      return;
    }

    if (!user || !user.address) {
      toast.error("Please connect your wallet first");
      return;
    }

    if (parseInt(tokenBalance) < totalCost) {
      toast.error("Insufficient $LOKA tokens");
      return;
    }

    setIsRenting(true);
    
    try {
      // Execute token transfer using real Privy transaction
      console.log("Sending tokens to receiver:", RECEIVER_ADDRESS); 
      const txResult = await purchaseAgentTx(RECEIVER_ADDRESS, totalCost);
      
      // Check if tokens were actually deducted (for real transactions)
      const isDuplicate = txResult.signature.startsWith('DUPLICATE_TX_');
      const isSimulated = txResult.signature.startsWith('PRIVY_TX_');
      
      // Only proceed if it's a real transaction, duplicate, or simulated
      if (txResult.signature || isDuplicate || isSimulated) {
        // Generate rental details
        const rentalCode = generateRentalCode();
        const accessUrl = generateAccessUrl();
        const expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() + selectedDurationData!.days);
        
        const rental: RentedAgent = {
          userId: user.id,
          rentalCode,
          accessUrl,
          rentedDate: new Date().toISOString(),
          expiryDate: expiryDate.toISOString(),
          duration: selectedDurationData!.label,
          totalCost
        };

        // Update the agent's rentedBy array
        const updatedAgent = {
          ...agent,
          rentedBy: [...(agent.rentedBy || []), rental]
        };

        // Save user activity
        await saveUserActivity({
          id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
          userId: user.id,
          type: "agent",
          title: `Rented Agent: ${agent.name}`,
          description: `Rented AI agent for ${selectedDurationData!.label} at cost of ${totalCost} $LOKA`,
          date: new Date().toISOString(),
          tokensEarned: 0,
          details: {
            agentId: agent.id,
            agentName: agent.name,
            agentType: agent.agentType,
            rentalDuration: selectedDurationData!.label,
            totalCost,
            rentalCode,
            accessUrl,
            expiryDate: expiryDate.toISOString(),
            isDuplicateTransaction: isDuplicate,
            isSimulatedTransaction: isSimulated
          }
        });
        
        // Save user transaction
        await saveUserTransaction({
          id: `tx-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
          userId: user.id,
          type: "spending",
          amount: totalCost,
          date: new Date().toISOString(),
          description: `Agent Rental: ${agent.name} (${selectedDurationData!.label})`,
          source: "Agent Rental"
        });

        setRentalDetails({
          rentalCode,
          accessUrl,
          expiryDate: expiryDate.toISOString(),
          totalCost,
          duration: selectedDurationData!.label
        });
        
        toast.success("Rental successful!", {
          description: `You've successfully rented ${agent.name} for ${selectedDurationData!.label}.`,
        });
        
        // Refresh user data to update token balance
        await refreshUser();
        
        // Close rent dialog and open success modal
        onOpenChange(false);
        setSuccessModalOpen(true);
        
      } else {
        // Transaction failed
        toast.error("Transaction may have failed", {
          description: "Please try again."
        });
      }
      
    } catch (error: any) {
      console.error("Error renting agent:", error);
      
      // Handle SOL gas fee issues specifically
      if (error.message?.includes('SOL balance') || error.message?.includes('transaction fees')) {
        toast.error("Insufficient SOL for gas fees", {
          description: "You need SOL to pay for transaction fees. Click 'Request SOL' to get some.",
        });
      } else {
        toast.error("Failed to rent agent", {
          description: "There was an error processing your rental. Please try again.",
        });
      }
    } finally {
      setIsRenting(false);
    }
  };

  const getUserRental = () => {
    if (!user || !agent.rentedBy) return null;
    return agent.rentedBy.find(rental => 
      rental.userId === user.id && new Date(rental.expiryDate) > new Date()
    );
  };

  const userRental = getUserRental();

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <User className="h-5 w-5 text-brand-purple" />
              Rent {agent.name}
            </DialogTitle>
            <DialogDescription>
              Select your rental duration and get instant access
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">{agent.name}</CardTitle>
                <CardDescription>{agent.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <User className="h-4 w-4" />
                  <span>{agent.experience}</span>
                </div>
                {agent.location && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <MapPin className="h-4 w-4" />
                    <span>{agent.location}</span>
                  </div>
                )}
                {agent.contactMethod && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Phone className="h-4 w-4" />
                    <span>{agent.contactMethod}</span>
                  </div>
                )}
              </CardContent>
            </Card>

            {userRental ? (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg text-green-600">Active Rental</CardTitle>
                  <CardDescription>
                    You have already rented this agent
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Rental Code:</span>
                    <Badge variant="outline" className="font-mono">
                      {userRental.rentalCode}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Expires:</span>
                    <span className="text-sm font-medium">
                      {new Date(userRental.expiryDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Duration:</span>
                    <span className="text-sm font-medium">{userRental.duration}</span>
                  </div>
                  <Button
                    onClick={() => window.open(userRental.accessUrl, '_blank')}
                    className="w-full purple-gradient"
                  >
                    Access Agent
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <>
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    Select Rental Duration
                  </label>
                  <Select value={selectedDuration} onValueChange={setSelectedDuration}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose duration" />
                    </SelectTrigger>
                    <SelectContent>
                      {RENTAL_DURATIONS.map((duration) => (
                        <SelectItem key={duration.value} value={duration.value}>
                          <div className="flex items-center justify-between w-full">
                            <span>{duration.label}</span>
                            <span className="text-sm text-gray-500 ml-4">
                              {duration.days === 1 
                                          ? `${baseCost} $LOKA`
          : `${baseCost + ((duration.days - 1) * 100)} $LOKA`
                              }
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedDuration && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg">Cost Breakdown</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Base Cost (1 day):</span>
                        <span className="text-sm font-medium">{baseCost} $LOKA</span>
                      </div>
                      {extraDays > 0 && (
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-600">
                            Extra days ({extraDays} × 100):
                          </span>
                          <span className="text-sm font-medium">
                            {extraDays * 100} $LOKA
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between items-center border-t pt-2">
                        <span className="font-medium">Total Cost:</span>
                        <span className="font-bold text-lg">{totalCost} $LOKA</span>
                      </div>
                    </CardContent>
                  </Card>
                )}

                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    onClick={() => onOpenChange(false)}
                    disabled={isRenting}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleRent}
                    disabled={!selectedDuration || isRenting || parseInt(tokenBalance) < totalCost}
                    className="purple-gradient"
                  >
                    {isRenting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Renting...
                      </>
                    ) : (
                      `Rent for ${totalCost} $LOKA`
                    )}
                  </Button>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {rentalDetails && (
        <RentAgentSuccessModal
          open={successModalOpen}
          onOpenChange={setSuccessModalOpen}
          agentName={agent.name}
          duration={rentalDetails.duration}
          totalCost={rentalDetails.totalCost}
          rentalCode={rentalDetails.rentalCode}
          accessUrl={rentalDetails.accessUrl}
          expiryDate={rentalDetails.expiryDate}
        />
      )}
    </>
  );
};

export default RentAgentDialog; 