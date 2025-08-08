import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import MainLayout from "@/components/layout/MainLayout";
import { useWeb3 } from "@/contexts/PrivyWeb3Context";
import { toast } from "sonner";
import ContestService, { Contest } from "@/services/ContestService";
import TokenService from "@/services/TokenService";
import { saveUserActivity, saveUserTransaction } from "@/services/firebase";
import usePrivyTransactions from "@/hooks/usePrivyTransactions";

// Import our refactored components
import {
  SponsorHeader,
  ContestCard,
  EmptyContestState,
  CreateContestDialog,
  DeleteContestDialog,
  EditContestDialog,
  Judge,
} from "@/components/sponsor-dashboard";

// Use the exported ContestForm type
import { ContestForm } from "@/components/sponsor-dashboard/CreateContestDialog";

const SponsorDashboard = () => {
  const navigate = useNavigate();
  const { user, isConnected, tokenBalance, fetchTokenBalance, address } = useWeb3();
  const { sponsorContest, requestSolAirdrop, isReady } = usePrivyTransactions();
  
  // Check if user is logged in and is a sponsor
  const isSponsor = user?.role === "sponsor";
  
  // Redirect non-sponsors to dashboard
  useEffect(() => {
    if (user && user.role !== "sponsor") {
      navigate("/dashboard");
    } else if (!isConnected) {
      navigate("/");
    }
  }, [user, isConnected, navigate]);
  
  // State for my contests
  const [myContests, setMyContests] = useState<Contest[]>([]);
  const [loading, setLoading] = useState(true);
  const [balanceLoading, setBalanceLoading] = useState(false);
  
  // New contest state
  const [showNewContestDialog, setShowNewContestDialog] = useState(false);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [judges, setJudges] = useState<Judge[]>([{ name: "", avatar: "", role: "" }]);
  const [creating, setCreating] = useState(false);
  const [confirmingPayment, setConfirmingPayment] = useState(false);
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  
  // Delete contest state
  const [contestToDelete, setContestToDelete] = useState<Contest | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);
  
  // Edit contest state
  const [contestToEdit, setContestToEdit] = useState<Contest | null>(null);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [updating, setUpdating] = useState(false);
  
  // Contest form state
  const [contestForm, setContestForm] = useState<ContestForm>({
    title: "",
    description: "",
    category: "coding",
    entryFee: 10,
    prizePool: 500,
    endDate: "",
    featured: false,
    difficulty: "medium",
    instructions: "",
    requirements: "",
    judges: [],
    contestType: "other",
    theme: ""
  });
  const [insufficientFunds, setInsufficientFunds] = useState(false);
  const [requestingSolAirdrop, setRequestingSolAirdrop] = useState(false);
  
  useEffect(() => {
    // Fetch sponsor's contests on component mount
    if (user?.address) {
      fetchMyContests();
    }
  }, [user?.address]);
  
  // Fetch sponsor's contests
  const fetchMyContests = async () => {
    if (!user?.address) return;
    
    try {
      // This would be updated to fetch only the sponsor's contests
      const allContests = await ContestService.getContests();
      const sponsorContests = allContests.filter(
        contest => contest.sponsorId === user.address
      );
      console.log("Retrieved sponsor contests:", sponsorContests);
      console.log("Checking for judges in sponsor contests:");
      sponsorContests.forEach(contest => {
        console.log(`Contest ${contest.id} judges:`, contest.judges);
      });
      setMyContests(sponsorContests);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching contests:", error);
      toast.error("Failed to load your contests");
      setLoading(false);
    }
  };
  
  // Handle form input changes
  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setContestForm(prev => ({
      ...prev,
      [name]: name === "entryFee" || name === "prizePool" 
        ? parseFloat(value) 
        : value
    }));
    
    // Check if the user has sufficient funds when prize pool changes
    if (name === "prizePool") {
      checkSufficientFunds(parseFloat(value));
    }
  };
  
  // Check if user has sufficient token balance
  const checkSufficientFunds = (prizeAmount: number) => {
    const balance = parseFloat(tokenBalance);
    setInsufficientFunds(balance < prizeAmount);
  };
  
  // Handle select input changes
  const handleSelectChange = (name: string, value: string) => {
    setContestForm(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  // Handle date changes
  const handleDateChange = (date: Date | undefined) => {
    setEndDate(date);
    if (date) {
      setContestForm(prev => ({
        ...prev,
        endDate: date.toISOString()
      }));
    }
  };
  
  // Handle featured checkbox change
  const handleFeaturedChange = (checked: boolean) => {
    setContestForm(prev => ({ 
      ...prev, 
      featured: checked 
    }));
  };
  
  // Handle adding a judge
  const addJudge = () => {
    if (judges.length < 3) {
      setJudges([...judges, { name: "", avatar: "", role: "" }]);
    }
  };
  
  // Handle removing a judge
  const removeJudge = (index: number) => {
    if (judges.length > 1) {
      const updatedJudges = [...judges];
      updatedJudges.splice(index, 1);
      setJudges(updatedJudges);
    }
  };
  
  // Handle judge input changes
  const handleJudgeChange = (index: number, field: keyof Judge, value: string) => {
    const updatedJudges = [...judges];
    updatedJudges[index] = { 
      ...updatedJudges[index], 
      [field]: value,
      // Generate random avatar URL when name changes if avatar is empty
      ...(field === 'name' && !updatedJudges[index].avatar && value 
        ? { avatar: `https://api.dicebear.com/6.x/avataaars/svg?seed=${value.replace(/\s+/g, '')}${Math.floor(Math.random() * 1000)}` } 
        : {})
    };
    setJudges(updatedJudges);
  };
  
  // Deduct tokens for contest creation
  const deductTokensForContest = async (prizePool: number): Promise<boolean> => {
    if (!user?.address) {
      toast.error("Please connect your wallet");
      return false;
    }
    
    try {
      setConfirmingPayment(true);
      
      // Check if user has enough tokens
      const balanceNum = parseFloat(tokenBalance);
      if (balanceNum < prizePool) {
        toast.error("Insufficient funds", {
          description: "You don't have enough $LOKA tokens to create this contest.",
        });
        setInsufficientFunds(true);
        return false;
      }
      
      // Process payment using real Privy transaction
      const RECEIVER_ADDRESS = 'EhFTWzaEXM9baSFSMM22cJiG8KjmsMLiFWi27DVc2Zq6';
      const txResult = await sponsorContest(RECEIVER_ADDRESS, prizePool);
      
      // Save user activity
      await saveUserActivity({
        id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
        userId: user.id,
        type: "contest",
        title: `Created Contest: ${contestForm.title}`,
        description: `Created a new contest with ${prizePool} $LOKA prize pool`,
        date: new Date().toISOString(),
        tokensEarned: 0,
        details: {
          contestTitle: contestForm.title,
          prizePool: prizePool,
          category: contestForm.category,
          difficulty: contestForm.difficulty
        }
      });
      
      // Save user transaction
      await saveUserTransaction({
        id: `tx-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
        userId: user.id,
        type: "spending",
        amount: prizePool,
        date: new Date().toISOString(),
        description: `Contest Creation: ${contestForm.title}`,
        source: "Contest Creation"
      });
      
      // Update token balance
      await fetchTokenBalance();
      
      toast.success("Payment processed", {
        description: `${prizePool} $LOKA tokens have been allocated to the prize pool.`,
      });
      
      setPaymentConfirmed(true);
      setInsufficientFunds(false);
      return true;
    } catch (error: any) {
      console.error("Error processing payment:", error);
      
      // Handle SOL gas fee issues specifically
      if (error.message?.includes('SOL balance') || error.message?.includes('transaction fees')) {
        toast.error("Insufficient SOL for gas fees", {
          description: "You need SOL to pay for transaction fees on Solana.",
          action: {
            label: "Get SOL Airdrop",
            onClick: async () => {
              setRequestingSolAirdrop(true);
              try {
                const success = await requestSolAirdrop();
                if (success) {
                  toast.success("SOL airdrop successful! You can now try creating the contest again.");
                } else {
                  toast.error("SOL airdrop failed. Please try again later.");
                }
              } finally {
                setRequestingSolAirdrop(false);
              }
            }
          }
        });
        return false;
      }
      
      toast.error("Payment failed", {
        description: error.message || "There was an error processing your payment. Please try again.",
      });
      return false;
    } finally {
      setConfirmingPayment(false);
    }
  };
  
  const handleCreateContest = async () => {
    // Logic to create contest with judges
    if (!user?.address) {
      toast.error("Please connect your wallet");
      return;
    }
    
    try {
      setCreating(true);
      
      // Validate form
      if (!contestForm.title || !contestForm.description || !contestForm.endDate) {
        toast.error("Please fill all required fields");
        setCreating(false);
        return;
      }
      
      // Process judges data
      const processedJudges = judges
        .filter(judge => judge.name.trim() !== '')
        .map(judge => ({
          name: judge.name,
          avatar: judge.avatar || `https://api.dicebear.com/6.x/avataaars/svg?seed=${judge.name.replace(/\s+/g, '')}`,
          role: judge.role || "Judge"
        }));
        
      console.log("Processed judges for contest creation:", processedJudges);
      
      // Allocate tokens for prize pool
      const tokenSuccess = await deductTokensForContest(contestForm.prizePool);
      if (!tokenSuccess) {
        setCreating(false);
        return;
      }
      
      // Create contest with judges data
      const contestWithJudges = {
        ...contestForm,
        judges: processedJudges
      };
      
      console.log("Creating contest with data:", contestWithJudges);
      
      const contestId = await ContestService.createContest(
        contestWithJudges,
        user.address
      );
      
      if (contestId) {
        toast.success("Contest created successfully!");
        // Reset form
        setContestForm({
          title: "",
          description: "",
          category: "coding",
          entryFee: 10,
          prizePool: 500,
          endDate: "",
          featured: false,
          difficulty: "medium",
          instructions: "",
          requirements: "",
          judges: [],
          contestType: "other",
          theme: ""
        });
        setJudges([{ name: "", avatar: "", role: "" }]);
        setEndDate(undefined);
        setPaymentConfirmed(false);
        
        // Refresh contests
        fetchMyContests();
        
        // Close dialog
        setShowNewContestDialog(false);
      } else {
        toast.error("Failed to create contest");
      }
    } catch (error) {
      console.error("Error creating contest:", error);
      toast.error("Failed to create contest");
    } finally {
      setCreating(false);
      setConfirmingPayment(false);
    }
  };
  
  const handleEditContest = async (updatedContest: Partial<Contest>) => {
    if (!contestToEdit || !user?.address) return;
    
    try {
      setUpdating(true);
      
      // Check if this user owns the contest
      if (contestToEdit.sponsorId !== user.address) {
        toast.error("Unauthorized: You can only edit contests you've created");
        setUpdating(false);
        setShowEditDialog(false);
        return;
      }
      
      // Update the contest
      const success = await ContestService.updateContest(
        contestToEdit.id,
        updatedContest,
        user.address
      );
      
      if (success) {
        toast.success("Contest updated successfully");
        
        // Save user activity
        await saveUserActivity({
          id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
          userId: user.id,
          type: "contest",
          title: `Updated Contest: ${contestToEdit.title}`,
          description: `Updated contest details`,
          date: new Date().toISOString(),
          tokensEarned: 0,
          details: {
            contestId: contestToEdit.id,
            contestTitle: contestToEdit.title
          }
        });
        
        // Refresh contests
        fetchMyContests();
        
        // Close dialog
        setShowEditDialog(false);
        setContestToEdit(null);
      } else {
        toast.error("Failed to update contest");
      }
    } catch (error) {
      console.error("Error updating contest:", error);
      toast.error("Failed to update contest");
    } finally {
      setUpdating(false);
    }
  };
  
  const handleRequestSolAirdrop = async () => {
    setRequestingSolAirdrop(true);
    try {
      const success = await requestSolAirdrop();
      if (success) {
        toast.success("SOL airdrop successful! You can now try creating the contest again.");
      } else {
        toast.error("SOL airdrop failed. Please try again later.");
      }
    } finally {
      setRequestingSolAirdrop(false);
    }
  };
  
  const handleDeleteContest = async () => {
    if (!contestToDelete || !user?.address) return;
    
    try {
      setDeleting(true);
      
      // Check if the contest belongs to the current user
      if (contestToDelete.sponsorId !== user.address) {
        toast.error("Unauthorized: You can only delete contests you've created");
        setDeleting(false);
        setShowDeleteDialog(false);
        return;
      }
      
      const success = await ContestService.deleteContest(
        contestToDelete.id,
        user.address
      );
      
      if (success) {
        toast.success("Contest deleted successfully");
        // Refresh contests
        fetchMyContests();
        // Close dialog
        setShowDeleteDialog(false);
        setContestToDelete(null);
      } else {
        toast.error("Failed to delete contest");
      }
    } catch (error) {
      console.error("Error deleting contest:", error);
      toast.error("Failed to delete contest");
    } finally {
      setDeleting(false);
    }
  };
  
  return (
    <MainLayout>
      <div className="container mx-auto py-8">
        <SponsorHeader
          onNewContestClick={() => setShowNewContestDialog(true)}
          username={user?.username}
          tokenBalance={tokenBalance}
          balanceLoading={balanceLoading}
        />

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-purple"></div>
          </div>
        ) : myContests.length === 0 ? (
          <EmptyContestState onCreateClick={() => setShowNewContestDialog(true)} />
        ) : (
          <div className="max-w-5xl mx-auto px-4 grid grid-cols-1 md:grid-cols-2 gap-6">
            {myContests.map((contest) => (
              <ContestCard
                key={contest.id}
                contest={contest}
                currentUserAddress={user?.address}
                onDelete={() => {
                  setContestToDelete(contest);
                  setShowDeleteDialog(true);
                }}
                onEditClick={(contest) => {
                  setContestToEdit(contest);
                  setShowEditDialog(true);
                }}
              />
            ))}
          </div>
        )}

        {/* Create Contest Dialog */}
        <CreateContestDialog
          open={showNewContestDialog}
          onOpenChange={setShowNewContestDialog}
          tokenBalance={tokenBalance}
          contestForm={contestForm}
          endDate={endDate}
          onInputChange={handleInputChange}
          onSelectChange={handleSelectChange}
          onDateChange={handleDateChange}
          onFeaturedChange={handleFeaturedChange}
          creating={creating}
          confirmingPayment={confirmingPayment}
          judges={judges}
          onJudgeChange={handleJudgeChange}
          onAddJudge={addJudge}
          onRemoveJudge={removeJudge}
          insufficientFunds={insufficientFunds}
          onCreateContest={handleCreateContest}
        />

        {/* Edit Contest Dialog */}
        <EditContestDialog
          open={showEditDialog}
          onOpenChange={setShowEditDialog}
          contest={contestToEdit}
          onSaveChanges={handleEditContest}
          updating={updating}
        />

        {/* Delete Contest Dialog */}
        <DeleteContestDialog
          open={showDeleteDialog}
          onOpenChange={setShowDeleteDialog}
          contest={contestToDelete}
          onDelete={handleDeleteContest}
          deleting={deleting}
        />
      </div>
    </MainLayout>
  );
};

export default SponsorDashboard;