import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, DollarSign, Info, Trophy, Users, CheckCircle2, ScrollText } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Contest } from "@/services/ContestService";

interface ContestDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  contest: Contest;
  sponsorName?: string;
  onEnterContest: () => void;
}

const ContestDetailsModal = ({
  isOpen,
  onClose,
  contest,
  sponsorName,
  onEnterContest,
}: ContestDetailsModalProps) => {
  // Format the end date
  const formattedEndDate = new Date(contest.endDate).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  
  // Calculate time remaining
  const timeRemaining = formatDistanceToNow(new Date(contest.endDate), { addSuffix: true });
  
  // Category display text
  const getCategoryText = (category: string) => {
    return category.charAt(0).toUpperCase() + category.slice(1);
  };
  
  // Difficulty display text and color
  const getDifficultyInfo = (difficulty?: string) => {
    if (!difficulty) return { text: "Medium", color: "bg-yellow-500/20 text-yellow-500" };
    
    const text = difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
    const colors = {
      easy: "bg-green-500/20 text-green-500",
      medium: "bg-yellow-500/20 text-yellow-500",
      hard: "bg-red-500/20 text-red-500",
    };
    
    return { 
      text, 
      color: difficulty in colors ? colors[difficulty as keyof typeof colors] : colors.medium 
    };
  };
  
  const difficultyInfo = getDifficultyInfo(contest.difficulty);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="text-xl">{contest.title}</DialogTitle>
          <DialogDescription>
            Created by {sponsorName || "LokaChaKra"}
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Category and Difficulty */}
          <div className="flex flex-wrap gap-2">
            <Badge className="bg-brand-purple/20 text-brand-purple border-brand-purple/30">
              {getCategoryText(contest.category)}
            </Badge>
            <Badge className={difficultyInfo.color}>
              {difficultyInfo.text} Difficulty
            </Badge>
          </div>
          
          {/* Description */}
          <div>
            <h3 className="text-sm font-medium text-gray-400 mb-2">Description</h3>
            <p className="text-gray-200">{contest.description}</p>
          </div>
          
          {/* Details grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-start gap-2">
              <Trophy className="h-5 w-5 text-yellow-500 mt-0.5" />
              <div>
                <h4 className="text-sm font-medium text-gray-400">Prize Pool</h4>
                <p className="text-lg font-bold">{contest.prizePool} TASK</p>
              </div>
            </div>
            
            <div className="flex items-start gap-2">
              <DollarSign className="h-5 w-5 text-brand-purple mt-0.5" />
              <div>
                <h4 className="text-sm font-medium text-gray-400">Entry Fee</h4>
                <p className="text-lg font-bold">{contest.entryFee} TASK</p>
              </div>
            </div>
            
            <div className="flex items-start gap-2">
              <Users className="h-5 w-5 text-brand-purple mt-0.5" />
              <div>
                <h4 className="text-sm font-medium text-gray-400">Participants</h4>
                <p className="text-lg font-bold">{contest.participants}</p>
              </div>
            </div>
            
            <div className="flex items-start gap-2">
              <Calendar className="h-5 w-5 text-brand-purple mt-0.5" />
              <div>
                <h4 className="text-sm font-medium text-gray-400">End Date</h4>
                <p className="text-gray-200">{formattedEndDate}</p>
                <p className="text-sm text-gray-400">Ends {timeRemaining}</p>
              </div>
            </div>
          </div>
          
          {/* Instructions */}
          {contest.instructions && (
            <div>
              <h3 className="text-sm font-medium text-gray-400 mb-2 flex items-center">
                <ScrollText className="h-4 w-4 mr-1" /> 
                Instructions
              </h3>
              <div className="bg-brand-dark-lighter rounded-md p-3 text-sm">
                {contest.instructions}
              </div>
            </div>
          )}
          
          {/* Requirements */}
          {contest.requirements && (
            <div>
              <h3 className="text-sm font-medium text-gray-400 mb-2 flex items-center">
                <CheckCircle2 className="h-4 w-4 mr-1" /> 
                Requirements
              </h3>
              <div className="bg-brand-dark-lighter rounded-md p-3 text-sm">
                {contest.requirements}
              </div>
            </div>
          )}
        </div>
        
        <DialogFooter className="mt-6">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button className="purple-gradient" onClick={onEnterContest}>
            Enter Contest
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ContestDetailsModal; 