import React from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CheckCircle, Trophy, Play, Calendar, ExternalLink } from 'lucide-react';
import { Contest } from '@/services/ContestService';

interface ContestSuccessModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contest: Contest | null;
  transactionHash?: string;
  onStartContest: () => void;
  onViewDashboard: () => void;
}

const ContestSuccessModal: React.FC<ContestSuccessModalProps> = ({
  open,
  onOpenChange,
  contest,
  transactionHash,
  onStartContest,
  onViewDashboard
}) => {
  if (!contest) return null;

  // Get Solana explorer transaction URL
  const getExplorerUrl = (hash: string) => {
    return `https://explorer.solana.com/tx/${hash}?cluster=devnet`;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl font-bold text-green-600 flex items-center justify-center gap-2">
            <CheckCircle className="h-8 w-8" />
            Contest Entered Successfully!
          </DialogTitle>
          <DialogDescription className="text-center text-lg mt-2">
            You've successfully joined <span className="font-bold text-brand-purple">"{contest.title}"</span>
          </DialogDescription>
        </DialogHeader>

        <div className="py-6 space-y-4">
          {/* Transaction Details */}
          <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg border border-green-200 dark:border-green-800">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-green-800 dark:text-green-200">Entry Fee Paid:</span>
              <span className="font-bold text-green-800 dark:text-green-200">{contest.entryFee} $TASK</span>
            </div>
            
            {transactionHash && !transactionHash.startsWith('CONTEST_ENTRY_') && (
              <div className="mt-3">
                <a 
                  href={getExplorerUrl(transactionHash)} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 text-blue-600 hover:text-blue-800 transition-colors text-sm"
                >
                  <ExternalLink size={14} />
                  View Transaction on Solana Explorer
                </a>
              </div>
            )}
          </div>

          {/* Contest Details */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-50 dark:bg-gray-800/50 p-3 rounded-lg">
              <div className="flex items-center gap-2 mb-1">
                <Trophy className="h-4 w-4 text-yellow-500" />
                <span className="text-sm font-medium">Prize Pool</span>
              </div>
              <span className="text-lg font-bold">{contest.prizePool} $TASK</span>
            </div>
            
            <div className="bg-gray-50 dark:bg-gray-800/50 p-3 rounded-lg">
              <div className="flex items-center gap-2 mb-1">
                <Calendar className="h-4 w-4 text-blue-500" />
                <span className="text-sm font-medium">Ends In</span>
              </div>
              <span className="text-lg font-bold">
                {Math.ceil((new Date(contest.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))} days
              </span>
            </div>
          </div>

          {/* Next Steps */}
          <div className="bg-brand-purple/10 p-4 rounded-lg border border-brand-purple/20">
            <h4 className="font-semibold text-brand-purple mb-2">What's Next?</h4>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              You can start the {contest.contestType === 'coding' ? 'coding challenge' : 'quiz'} now or come back later. 
              Your entry is secured and you can access it anytime from your dashboard.
            </p>
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-3">
          <Button
            variant="outline"
            onClick={onViewDashboard}
            className="w-full sm:w-auto border-brand-purple/30"
          >
            View Dashboard
          </Button>
          <Button
            onClick={onStartContest}
            className="w-full sm:w-auto purple-gradient"
          >
            <Play className="h-4 w-4 mr-2" />
            Start {contest.contestType === 'coding' ? 'Challenge' : 'Quiz'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ContestSuccessModal; 