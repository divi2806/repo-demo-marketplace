import React, { useState, useEffect } from 'react';
import { collection, query, where, orderBy, limit, onSnapshot, getDocs, doc, getDoc } from 'firebase/firestore';
import firebaseService from '@/services/firebase';
import { LeaderboardEntry } from '@/services/quiz-service';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Trophy, Clock, Medal, Gift, AlertCircle, CheckCircle } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle 
} from '@/components/ui/dialog';
import TokenService from '@/services/TokenService';
import { saveUserTransaction, saveUserActivity } from '@/services/firebase';
import { toast } from 'sonner';
import { useWeb3 } from '@/contexts/Web3Context';

// Admin credentials - in a real application, this would be securely stored or managed via a backend
import { ADMIN_PRIVATE_KEY, TOKEN_MINT_ADDRESS } from '@/config/tokenConfig';

interface ContestLeaderboardProps {
  contestId: string;
  prizePool: number;
  contestTitle: string;
  limit?: number;
  onPrizeDistributed?: () => void;
  allowDistribution?: boolean;
}

const ContestLeaderboard: React.FC<ContestLeaderboardProps> = ({ 
  contestId, 
  prizePool,
  contestTitle,
  limit: entryLimit = 10,
  onPrizeDistributed,
  allowDistribution = true
}) => {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [distributing, setDistributing] = useState(false);
  const [showDistributeDialog, setShowDistributeDialog] = useState(false);
  const [distributionComplete, setDistributionComplete] = useState(false);
  const [distributionError, setDistributionError] = useState<string | null>(null);
  
  const { user } = useWeb3();

  useEffect(() => {
    // Set up real-time listener for leaderboard updates
    const leaderboardRef = collection(firebaseService.db, 'quizLeaderboard');
    const leaderboardQuery = query(
      leaderboardRef,
      where('contestId', '==', contestId),
      orderBy('score', 'desc'),
      orderBy('timeSpent', 'asc'),
      limit(entryLimit)
    );

    const unsubscribe = onSnapshot(leaderboardQuery, (snapshot) => {
      const leaderboardData: LeaderboardEntry[] = [];
      snapshot.forEach((doc) => {
        leaderboardData.push({ id: doc.id, ...doc.data() } as LeaderboardEntry);
      });
      
      setEntries(leaderboardData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching leaderboard data:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [contestId, entryLimit]);

  // Format time from seconds to MM:SS
  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  // Get medal emoji for position
  const getMedal = (position: number) => {
    switch (position) {
      case 0:
        return <Medal className="h-5 w-5 text-yellow-400" />;
      case 1:
        return <Medal className="h-5 w-5 text-gray-400" />;
      case 2:
        return <Medal className="h-5 w-5 text-amber-600" />;
      default:
        return null;
    }
  };

  // Calculate prize distribution (50% for 1st, 30% for 2nd, 20% for 3rd)
  const calculatePrize = (position: number): number => {
    switch (position) {
      case 0: // 1st place
        return Math.floor(prizePool * 0.5);
      case 1: // 2nd place
        return Math.floor(prizePool * 0.3);
      case 2: // 3rd place
        return Math.floor(prizePool * 0.2);
      default:
        return 0;
    }
  };

  // Distribute prizes to top 3 winners
  const distributePrizes = async () => {
    if (entries.length < 3) {
      setDistributionError("Not enough participants to distribute prizes. Need at least 3 participants.");
      return;
    }

    setDistributing(true);
    setDistributionError(null);
    
    try {
      // Get the top 3 winners
      const winners = entries.slice(0, 3);
      
      // For each winner, distribute their portion of the prize pool
      const successfulDistributions = [];
      
      for (let i = 0; i < winners.length; i++) {
        const winner = winners[i];
        const prize = calculatePrize(i);
        
        if (!winner.userId) {
          console.error(`Winner at position ${i+1} has no userId`);
          continue;
        }
        
        // Get the winner's wallet address from their userId
        // In a real implementation, you would need to look up the user's wallet address
        const userRef = doc(firebaseService.db, 'users', winner.userId);
        const userDoc = await getDoc(userRef);
        
        if (!userDoc.exists) {
          console.error(`User document not found for userId: ${winner.userId}`);
          continue;
        }
        
        const userData = userDoc.data();
        const winnerAddress = userData?.address;
        
        if (!winnerAddress) {
          console.error(`No wallet address found for user: ${winner.userId}`);
          continue;
        }
        
        // Distribute the prize to the winner from the admin wallet
        // In a real implementation, this would be done through a secure backend
        // This is simplified for demonstration purposes
        try {
          // Send tokens from the admin wallet to the winner
          const txHash = await TokenService.adminTransferTokens(
            winnerAddress,
            prize
          );
          
          // Record the transaction
          await saveUserTransaction({
            id: `tx-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
            userId: winner.userId,
            type: "earning",
            amount: prize,
            date: new Date().toISOString(),
            description: `Prize for ${i === 0 ? '1st' : i === 1 ? '2nd' : '3rd'} place in ${contestTitle}`,
            source: "Contest Prize"
          });
          
          // Record the activity
          await saveUserActivity({
            id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
            userId: winner.userId,
            type: "contest",
            title: `Won ${prize} $LOKA in ${contestTitle}`,
            description: `${i === 0 ? '1st' : i === 1 ? '2nd' : '3rd'} place prize for ${contestTitle}`,
            date: new Date().toISOString(),
            tokensEarned: prize,
            details: {
              contestId,
              contestTitle,
              placement: i + 1,
              score: winner.score
            }
          });
          
          if (user?.id) {
            // Record sponsor's activity of distributing prize
            await saveUserActivity({
              id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
              userId: user.id,
              type: "contest",
              title: `Distributed ${prize} $LOKA to ${winner.username}`,
              description: `Sent ${i === 0 ? '1st' : i === 1 ? '2nd' : '3rd'} place prize for ${contestTitle}`,
              date: new Date().toISOString(),
              tokensEarned: 0,
              details: {
                contestId,
                contestTitle,
                recipientId: winner.userId,
                recipientUsername: winner.username,
                placement: i + 1,
                amount: prize
              }
            });
          }
          
          successfulDistributions.push({
            position: i,
            username: winner.username,
            amount: prize,
            txHash
          });
        } catch (error) {
          console.error(`Error distributing prize to ${winner.username}:`, error);
          throw error;
        }
      }
      
      if (successfulDistributions.length > 0) {
        setDistributionComplete(true);
        toast.success(`Prize distribution complete!`, {
          description: `Successfully distributed prizes to ${successfulDistributions.length} winners.`
        });
        
        // Notify parent component that prizes were distributed
        onPrizeDistributed && onPrizeDistributed();
      } else {
        throw new Error("No prizes were successfully distributed");
      }
    } catch (error) {
      console.error("Error distributing prizes:", error);
      setDistributionError(error instanceof Error ? error.message : "Failed to distribute prizes. Please try again.");
      toast.error("Prize distribution failed", {
        description: "There was an error distributing prizes. Please try again."
      });
    } finally {
      setDistributing(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Leaderboard</h3>
          <Skeleton className="h-10 w-32" />
        </div>
        {Array(5).fill(0).map((_, i) => (
          <div key={i} className="flex items-center gap-4">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-4 w-[200px]" />
              <Skeleton className="h-4 w-[160px]" />
            </div>
            <Skeleton className="h-8 w-16" />
          </div>
        ))}
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="text-center py-8">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-800 mb-4">
          <Trophy className="h-8 w-8 text-gray-400" />
        </div>
        <h3 className="text-lg font-semibold mb-2">No participants yet</h3>
        <p className="text-gray-400">The leaderboard will be displayed once users complete this contest.</p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-lg font-semibold">Leaderboard</h3>
            <p className="text-gray-400 text-sm">Top performers in this contest</p>
          </div>
          
          {allowDistribution && (
            <Button 
              onClick={() => setShowDistributeDialog(true)}
              disabled={distributionComplete || distributing}
              className="purple-gradient"
            >
              {distributionComplete ? (
                <CheckCircle className="h-4 w-4 mr-2" />
              ) : (
                <Gift className="h-4 w-4 mr-2" />
              )}
              {distributionComplete ? "Prizes Distributed" : "Distribute Prize Pool"}
            </Button>
          )}
        </div>
        
        <div className="space-y-3">
          {entries.map((entry, index) => (
            <div 
              key={entry.id} 
              className={`flex items-center p-3 rounded-lg ${index < 3 ? 'bg-brand-purple/10 border border-brand-purple/30' : 'bg-gray-800/50'}`}
            >
              <div className="flex items-center gap-3 flex-1">
                <div className="relative">
                  {index < 3 && (
                    <div className="absolute -top-1 -right-1">
                      {getMedal(index)}
                    </div>
                  )}
                  <Avatar className={`h-10 w-10 ${index === 0 ? 'border-2 border-yellow-400' : index === 1 ? 'border-2 border-gray-400' : index === 2 ? 'border-2 border-amber-600' : ''}`}>
                    <AvatarImage src={entry.avatarUrl} alt={entry.username} />
                    <AvatarFallback className="bg-gray-700">
                      {entry.username?.substring(0, 2).toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                </div>
                
                <div>
                  <div className="font-medium flex items-center">
                    {entry.username} 
                    {index < 3 && (
                      <span className="ml-2 text-xs bg-brand-purple/20 text-brand-purple px-2 py-0.5 rounded-full">
                        {calculatePrize(index)} $LOKA Prize
                      </span>
                    )}
                  </div>
                  <div className="text-gray-400 text-sm flex items-center gap-2">
                    <span className="flex items-center gap-1">
                      <Trophy className="h-3 w-3" />
                      Score: {entry.score}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      Time: {formatTime(entry.timeSpent)}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="text-right">
                <div className="text-xl font-bold">#{index + 1}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      
      {/* Distribute Prize Dialog */}
      <Dialog open={showDistributeDialog} onOpenChange={setShowDistributeDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Distribute Prize Pool</DialogTitle>
            <DialogDescription>
              Distribute the prize pool of {prizePool} $LOKA tokens to the top 3 winners.
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4 space-y-4">
            {distributionError && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-red-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium text-red-500">Error</p>
                  <p className="text-sm text-gray-300">{distributionError}</p>
                </div>
              </div>
            )}
            
            <div className="space-y-3">
              <h4 className="font-medium">Prize Distribution</h4>
              
              <div className="space-y-2">
                {entries.slice(0, 3).map((entry, index) => (
                  <div key={entry.id} className="flex items-center justify-between p-3 bg-gray-800 rounded-lg">
                    <div className="flex items-center gap-3">
                      {getMedal(index)}
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={entry.avatarUrl} alt={entry.username} />
                        <AvatarFallback className="bg-gray-700">
                          {entry.username?.substring(0, 2).toUpperCase() || "U"}
                        </AvatarFallback>
                      </Avatar>
                      <span>{entry.username}</span>
                    </div>
                    <div className="font-semibold text-brand-purple">
                      {calculatePrize(index)} $LOKA
                    </div>
                  </div>
                ))}
                
                {entries.length < 3 && (
                  <div className="text-center p-3 bg-gray-800/50 rounded-lg">
                    <p className="text-gray-400">
                      Need at least 3 participants to distribute prizes.
                      Currently have {entries.length} participant{entries.length !== 1 ? 's' : ''}.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setShowDistributeDialog(false)}
              disabled={distributing}
            >
              Cancel
            </Button>
            <Button 
              onClick={distributePrizes}
              disabled={distributing || entries.length < 3 || distributionComplete}
              className={distributing ? "bg-brand-purple/70" : "purple-gradient"}
            >
              {distributing ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Distributing...
                </>
              ) : distributionComplete ? (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Prizes Distributed
                </>
              ) : (
                <>
                  <Gift className="h-4 w-4 mr-2" />
                  Confirm Distribution
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ContestLeaderboard; 