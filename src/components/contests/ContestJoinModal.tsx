import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useWeb3 } from '@/contexts/PrivyWeb3Context';
import { Contest, saveContestEntry, hasUserEnteredContest, getUserContestScore } from '@/services/ContestService';
import { saveUserActivity, saveUserTransaction } from '@/services/firebase';
import { toast } from 'sonner';
import { AlertCircle, Award, Coins, Trophy, Loader2, Play, CheckCircle, BarChart, Clock } from 'lucide-react';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import firebaseService from '@/services/firebase';
import ContestSuccessModal from './ContestSuccessModal';
import usePrivyTransactions from '@/hooks/usePrivyTransactions';

// Receiver address for contest entry fees
const RECEIVER_ADDRESS = 'EhFTWzaEXM9baSFSMM22cJiG8KjmsMLiFWi27DVc2Zq6';

interface ContestJoinModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contest: Contest | null;
  hasJoined: boolean;
}

const ContestJoinModal: React.FC<ContestJoinModalProps> = ({
  open,
  onOpenChange,
  contest,
  hasJoined
}) => {
  const navigate = useNavigate();
  const { user, address, tokenBalance, fetchTokenBalance } = useWeb3();
  const { enterContest, requestSolAirdrop, isReady } = usePrivyTransactions();
  const [joining, setJoining] = useState(false);
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [processingError, setProcessingError] = useState<string | null>(null);
  const [userScore, setUserScore] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [userTimeSpent, setUserTimeSpent] = useState<number | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [transactionHash, setTransactionHash] = useState<string>('');
  const [requestingSolAirdrop, setRequestingSolAirdrop] = useState(false);
  
  const insufficientFunds = contest ? parseFloat(tokenBalance) < contest.entryFee : false;
  const isCodingContest = contest?.contestType === 'coding';
  
  // Check if user has completed this contest and get their score
  useEffect(() => {
    if (!open || !hasJoined || !user || !contest) return;
    
    const checkContestCompletion = async () => {
      setLoading(true);
      try {
        const score = await getUserContestScore(user.id, contest.id);
        setUserScore(score);
        
        if (score !== null) {
          // Query the leaderboard to get time spent
          const leaderboardRef = collection(firebaseService.db, 'quizLeaderboard');
          const q = query(
            leaderboardRef,
            where('userId', '==', user.id),
            where('contestId', '==', contest.id),
            limit(1)
          );
          
          const querySnapshot = await getDocs(q);
          if (!querySnapshot.empty) {
            const leaderboardData = querySnapshot.docs[0].data();
            setUserTimeSpent(leaderboardData.timeSpent || null);
          }
        }
      } catch (err) {
        console.error("Error fetching user's contest data:", err);
      } finally {
        setLoading(false);
      }
    };
    
    checkContestCompletion();
  }, [open, hasJoined, user, contest]);
  
  // Format time as MM:SS
  const formatTime = (seconds: number | null): string => {
    if (seconds === null) return "--:--";
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };
  
  // Handle joining contest
  const handleJoinContest = async () => {
    if (!contest || !user || !address) {
      console.error("Missing contest, user, or address data");
      toast.error("Missing data. Please try again.");
      return;
    }
    
    console.log("handleJoinContest called for contest:", contest.id, "hasJoined:", hasJoined, "contestType:", contest.contestType);
    
    try {
      setJoining(true);
      setProcessingError(null);
      console.log("Starting contest join process for contest:", contest.id);
      
      // Set default contest type to "other" if not specified
      const effectiveContestType = contest.contestType || "other";
      
      // Check if user has already joined this contest
      if (hasJoined) {
        console.log("User has already joined this contest - proceeding to quiz directly");
        setPaymentConfirmed(true);
        
        // IMPORTANT: Navigate to dedicated quiz page for ALL contest types
        // Clone the contest to avoid modifying the original prop and format theme data
        const quizContest = { ...contest };
        
        // Ensure contestType is always set to a valid value
        if (!quizContest.contestType || !['coding', 'video', 'other'].includes(quizContest.contestType)) {
          quizContest.contestType = 'other';
        }
        
        quizContest.theme = `${quizContest.title}||${quizContest.description}${quizContest.theme ? `||${quizContest.theme}` : ''}`;
        
        console.log("Navigating to quiz page for existing participant:", quizContest.id);
        
        // Close the modal
        onOpenChange(false);
        
        // Navigate to quiz page with contest data
        navigate('/contests/quiz', { 
          state: { contest: quizContest } 
        });
        return;
      }
      
      try {
        const hasAlreadyJoined = await hasUserEnteredContest(user.id, contest.id);
        if (hasAlreadyJoined) {
          console.log("User has already joined this contest - proceeding to quiz directly");
          setPaymentConfirmed(true);
          
          // IMPORTANT: Navigate to dedicated quiz page for ALL contest types
          const quizContest = { ...contest };
          
          // Ensure contestType is always set to a valid value
          if (!quizContest.contestType || !['coding', 'video', 'other'].includes(quizContest.contestType)) {
            quizContest.contestType = 'other';
          }
          
          quizContest.theme = `${quizContest.title}||${quizContest.description}${quizContest.theme ? `||${quizContest.theme}` : ''}`;
          
          // Close the modal
          onOpenChange(false);
          
          // Navigate to quiz page with contest data
          navigate('/contests/quiz', { 
            state: { contest: quizContest } 
          });
          return;
        }
      } catch (error) {
        console.error("Error checking if user has joined:", error);
        // Continue with payment process if check fails
      }
      
      // Process payment - using enterContest method
      console.log(`Processing payment of ${contest.entryFee} TASK tokens from address ${address}`);
      
      // Attempt to process the payment
      let txHash;
      try {
        const txResult = await enterContest(RECEIVER_ADDRESS, contest.entryFee);
        txHash = txResult.signature;
        console.log("Contest entry payment successful:", txHash);
      } catch (paymentError: any) {
        console.error("Payment processing error:", paymentError);
        setProcessingError(`Payment failed: ${paymentError.message || "Transaction error"}`);
        throw new Error(`Payment failed: ${paymentError.message || "Transaction error"}`);
      }
      
      // Save contest entry to database
      try {
        await saveContestEntry({
          contestId: contest.id,
          userId: user.id,
          entryTimestamp: new Date().toISOString(),
          transactionHash: txHash || 'tx_simulated'
        });
        console.log("Contest entry record saved");
      } catch (dbError) {
        console.error("Database error saving contest entry:", dbError);
        setProcessingError("Failed to save your contest entry. Please contact support.");
        throw new Error("Failed to save contest entry");
      }
      
      // Save user activity
      await saveUserActivity({
        id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
        userId: user.id,
        type: "contest",
        title: `Joined Contest: ${contest.title}`,
        description: `Entered contest with ${contest.entryFee} $TASK entry fee`,
        date: new Date().toISOString(),
        tokensEarned: 0,
        details: {
          contestId: contest.id,
          contestTitle: contest.title,
          entryFee: contest.entryFee,
          contestType: effectiveContestType
        }
      });
      
      // Save user transaction
      await saveUserTransaction({
        id: `tx-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
        userId: user.id,
        type: "spending",
        amount: contest.entryFee,
        date: new Date().toISOString(),
        description: `Contest Entry: ${contest.title}`,
        source: "Contest Entry"
      });
      
      // Update token balance
      await fetchTokenBalance();
      
      toast.success("Successfully joined the contest!", {
        description: `${contest.entryFee} $TASK tokens have been deducted from your balance.`
      });
      
      setPaymentConfirmed(true);
      
      // IMPORTANT: Navigate to dedicated quiz page for ALL contest types
      console.log("Navigating to quiz page for new participant");
      
      // Clone the contest to avoid modifying the original prop
      const quizContest = { ...contest };
      
      // If contest type is not specified, set it to "other" for the quiz
      if (!quizContest.contestType || !['coding', 'video', 'other'].includes(quizContest.contestType)) {
        quizContest.contestType = 'other';
      }
      
      // Always format theme data with structured format for better context
      quizContest.theme = `${quizContest.title}||${quizContest.description}${quizContest.theme ? `||${quizContest.theme}` : ''}`;
      
      console.log("Setting up quiz with contest type:", quizContest.contestType);
      
      // Close the modal
      onOpenChange(false);
      
      // Navigate to quiz page with contest data
      navigate('/contests/quiz', { 
        state: { contest: quizContest } 
      });
      
    } catch (error) {
      console.error('Error joining contest:', error);
      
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
                  toast.success("SOL airdrop successful! You can now try joining the contest again.");
                } else {
                  toast.error("SOL airdrop failed. Please try again later.");
                }
              } finally {
                setRequestingSolAirdrop(false);
              }
            }
          }
        });
        setJoining(false);
        return;
      }
      
      toast.error("Failed to join contest", {
        description: processingError || "There was an error processing your entry. Please try again."
      });
    } finally {
      setJoining(false);
    }
  };
  
  // Handle starting contest from success modal
  const handleStartContest = () => {
    setShowSuccessModal(false);
    
    // Navigate to quiz with contest data
    const quizContest = { ...contest };
    if (!quizContest.contestType || !['coding', 'video', 'other'].includes(quizContest.contestType)) {
      quizContest.contestType = 'other';
    }
    quizContest.theme = `${quizContest.title}||${quizContest.description}${quizContest.theme ? `||${quizContest.theme}` : ''}`;
    
    navigate('/contests/quiz', { 
      state: { contest: quizContest } 
    });
  };
  
  // Handle viewing dashboard from success modal
  const handleViewDashboard = () => {
    setShowSuccessModal(false);
    navigate('/dashboard');
  };
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">
            {userScore !== null ? "Contest Completed" : (hasJoined ? "Continue Contest" : "Join Contest")}
          </DialogTitle>
          <DialogDescription>
            {userScore !== null 
              ? `You've already completed this ${isCodingContest ? 'coding challenge' : 'quiz'}` 
              : (hasJoined 
                ? `Continue your progress in this ${isCodingContest ? 'coding challenge' : 'quiz'}` 
                : `Review the details before joining this ${isCodingContest ? 'coding challenge' : 'contest'}`)}
          </DialogDescription>
        </DialogHeader>
        
        {contest && (
          <div className="py-4 space-y-4">
            <div>
              <h3 className="font-semibold text-lg">{contest.title}</h3>
              <p className="text-gray-400 mt-1">{contest.description}</p>
            </div>
            
            {/* Show score if user has completed the contest */}
            {userScore !== null && (
              <div className="bg-brand-purple/10 border border-brand-purple/30 p-4 rounded-lg mb-4">
                <div className="flex items-center mb-2">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
                  <h3 className="font-semibold">Your Result</h3>
                </div>
                <div className="flex items-center justify-center my-4">
                  <div className="relative w-24 h-24">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-2xl font-bold text-brand-purple">{userScore}%</div>
                    </div>
                    <svg className="w-full h-full" viewBox="0 0 100 100">
                      <circle 
                        className="text-gray-700 stroke-current" 
                        strokeWidth="8" 
                        fill="transparent" 
                        r="40" 
                        cx="50" 
                        cy="50" 
                      />
                      <circle 
                        className="text-brand-purple stroke-current" 
                        strokeWidth="8" 
                        strokeLinecap="round" 
                        fill="transparent" 
                        r="40" 
                        cx="50" 
                        cy="50" 
                        strokeDasharray={`${2 * Math.PI * 40}`} 
                        strokeDashoffset={`${2 * Math.PI * 40 * (1 - userScore / 100)}`} 
                        transform="rotate(-90 50 50)" 
                      />
                    </svg>
                  </div>
                </div>
                <div className="text-center">
                  {userTimeSpent !== null && (
                    <div className="flex items-center justify-center gap-1 text-sm text-gray-400 mb-2">
                      <Clock className="h-3 w-3" />
                      <span>Time: {formatTime(userTimeSpent)}</span>
                    </div>
                  )}
                  <p className="text-sm text-gray-400">
                    {userScore >= 70 
                      ? `Great job! You've successfully completed this ${isCodingContest ? 'challenge' : 'quiz'}.` 
                      : `Nice try! You can view your position on the leaderboard.`}
                  </p>
                </div>
              </div>
            )}
            
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gray-800/50 p-3 rounded-lg">
                <p className="text-sm text-gray-400">Entry Fee</p>
                <p className="font-semibold flex items-center">
                  <Coins className="h-4 w-4 mr-2 text-brand-purple" />
                  {contest.entryFee} TASK
                </p>
              </div>
              
              <div className="bg-gray-800/50 p-3 rounded-lg">
                <p className="text-sm text-gray-400">Prize Pool</p>
                <p className="font-semibold flex items-center">
                  <Trophy className="h-4 w-4 mr-2 text-yellow-500" />
                  {contest.prizePool} TASK
                </p>
              </div>
            </div>
            
            {!hasJoined && (
              <div className="mt-2">
                <p className="text-sm text-gray-400 mb-2">Your balance:</p>
                <p className="font-medium text-lg">{tokenBalance} TASK</p>
                {insufficientFunds && (
                  <div className="flex items-center gap-2 mt-2 text-amber-500 text-sm">
                    <AlertCircle className="h-4 w-4" />
                    <span>Insufficient funds</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
        
        <DialogFooter className="flex-col sm:flex-row gap-3">
          {loading ? (
            <Button disabled className="w-full">
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Loading...
            </Button>
          ) : userScore !== null ? (
            <>
              <Button 
                className="w-full sm:w-auto"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Close
              </Button>
              <Button 
                className="w-full sm:w-auto purple-gradient" 
                onClick={() => {
                  onOpenChange(false);
                  navigate(`/contests/leaderboard/${contest?.id}`);
                }}
              >
                <BarChart className="h-4 w-4 mr-2" />
                View Leaderboard
              </Button>
            </>
          ) : (
            <>
              <Button 
                className="w-full sm:w-auto"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Close
              </Button>
              <Button 
                className="w-full sm:w-auto purple-gradient" 
                onClick={handleJoinContest}
                disabled={!contest || insufficientFunds || joining}
              >
                {joining ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : hasJoined ? (
                  <>
                    <Play className="h-4 w-4 mr-2" />
                    Continue {isCodingContest ? 'Challenge' : 'Quiz'}
                  </>
                ) : (
                  <>
                    <Trophy className="h-4 w-4 mr-2" />
                    Enter Contest
                  </>
                )}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ContestJoinModal;