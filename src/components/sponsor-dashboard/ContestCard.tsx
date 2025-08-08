import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trophy, Calendar, DollarSign, Users, Sparkles, Eye, Info, Trash2, ArrowUpRight, Award, Edit } from "lucide-react";
import { Contest } from "@/services/ContestService";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ContestLeaderboard } from "./";

interface ContestCardProps {
  contest: Contest;
  onDeleteClick?: (contest: Contest) => void;
  onEditClick?: (contest: Contest) => void;
  onDelete?: () => void;
  currentUserAddress?: string;
}

const ContestCard = ({ 
  contest, 
  onDeleteClick, 
  onEditClick, 
  onDelete, 
  currentUserAddress 
}: ContestCardProps) => {
  const navigate = useNavigate();
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [prizeDistributed, setPrizeDistributed] = useState(false);
  
  // Check if current user is the creator of this contest
  const isContestCreator = currentUserAddress && contest.sponsorId === currentUserAddress;
  
  // Format date
  const formattedDate = new Date(contest.endDate).toLocaleDateString("en-US", {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
  
  // Check if contest is active
  const isActive = new Date(contest.endDate) > new Date();
  
  // Handle prize distribution completion
  const handlePrizeDistributed = () => {
    setPrizeDistributed(true);
  };
  
  return (
    <>
      <Card className="bg-gray-800/50 border-gray-700 hover:border-gray-600 transition overflow-hidden">
        <CardHeader className="pb-4">
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-xl text-white">{contest.title}</CardTitle>
              <CardDescription className="text-gray-400 mt-1 line-clamp-2">
                {contest.description}
              </CardDescription>
            </div>
            
            <div className="flex items-center gap-2">
              <div className="flex gap-1 items-center">
                <Badge 
                  className={`${
                    isActive ? 'bg-green-500/10 text-green-500' : 'bg-yellow-500/10 text-yellow-500'
                  }`}
                >
                  {isActive ? 'Active' : 'Completed'}
                </Badge>
                
                <Badge 
                  className={`capitalize bg-purple-500/10 text-purple-500`}
                >
                  {contest.difficulty}
                </Badge>
              </div>
              
              {/* Delete button for contest creators */}
              {isContestCreator && (
                <div className="flex gap-1">
                  {onEditClick && (
                    <button 
                      onClick={() => onEditClick(contest)}
                      className="p-1.5 rounded-full hover:bg-blue-500/10 text-gray-400 hover:text-blue-400 transition-colors"
                      title="Edit Contest"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                  )}
                  {onDeleteClick && (
                    <button 
                      onClick={() => onDeleteClick(contest)}
                      className="p-1.5 rounded-full hover:bg-red-500/10 text-gray-400 hover:text-red-500 transition-colors"
                      title="Delete Contest"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="pb-4">
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <div className="flex items-center gap-3">
              <div className="bg-purple-500/10 p-2 rounded-full">
                <DollarSign className="h-4 w-4 text-purple-500" />
              </div>
              <div>
                <div className="text-gray-400 text-xs">Prize Pool</div>
                <div className="font-semibold text-white">{contest.prizePool} TASK</div>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="bg-blue-500/10 p-2 rounded-full">
                <Users className="h-4 w-4 text-blue-500" />
              </div>
              <div>
                <div className="text-gray-400 text-xs">Participants</div>
                <div className="font-semibold text-white">{contest.participants}</div>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="bg-amber-500/10 p-2 rounded-full">
                <Trophy className="h-4 w-4 text-amber-500" />
              </div>
              <div>
                <div className="text-gray-400 text-xs">Entry Fee</div>
                <div className="font-semibold text-white">{contest.entryFee} TASK</div>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="bg-emerald-500/10 p-2 rounded-full">
                <Calendar className="h-4 w-4 text-emerald-500" />
              </div>
              <div>
                <div className="text-gray-400 text-xs">End Date</div>
                <div className="font-semibold text-white">{formattedDate}</div>
              </div>
            </div>
          </div>
          
          {/* Judges section */}
          {contest.judges && contest.judges.length > 0 && (
            <div className="mt-4">
              <div className="text-gray-400 text-xs mb-2">Judges</div>
              <div className="flex -space-x-2">
                {contest.judges.map((judge, idx) => (
                  <Avatar key={idx} className="h-8 w-8 border-2 border-gray-800">
                    <AvatarImage src={judge.avatar} alt={judge.name} />
                    <AvatarFallback className="bg-gray-700 text-xs">
                      {judge.name?.substring(0, 2).toUpperCase() || "J"}
                    </AvatarFallback>
                  </Avatar>
                ))}
              </div>
            </div>
          )}
        </CardContent>
        
        <CardFooter className="pt-2 flex flex-wrap gap-2">
          {isContestCreator ? (
            <>
              <Button 
                size="sm" 
                variant="outline" 
                className="flex-1 text-blue-400 border-blue-500/20 hover:bg-blue-500/10"
                onClick={() => onEditClick && onEditClick(contest)}
              >
                <Edit className="h-4 w-4 mr-2" />
                Edit
              </Button>
              
              <Button 
                size="sm" 
                variant="outline" 
                className="flex-1 text-red-400 border-red-500/20 hover:bg-red-500/10"
                onClick={() => onDeleteClick && onDeleteClick(contest)}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
            </>
          ) : (
            <Button 
              size="sm" 
              variant="outline" 
              className="flex-1"
              onClick={() => navigate(`/contests/${contest.id}`)}
            >
              <Eye className="h-4 w-4 mr-2" />
              View
            </Button>
          )}
          
          {contest.participants > 0 && (
            <Button 
              size="sm" 
              variant="outline" 
              className="flex-1 text-brand-purple bg-brand-purple/10 hover:bg-brand-purple/20 hover:text-brand-purple border-brand-purple/20"
              onClick={() => setShowLeaderboard(true)}
            >
              <Trophy className="h-4 w-4 mr-2" />
              {!isActive && prizeDistributed ? "Prizes Awarded" : "Leaderboard"}
            </Button>
          )}
        </CardFooter>
      </Card>
      
      {/* Leaderboard Dialog */}
      <Dialog open={showLeaderboard} onOpenChange={setShowLeaderboard}>
        <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-yellow-500" />
              {contest.title} - Leaderboard
            </DialogTitle>
          </DialogHeader>
          
          <ContestLeaderboard 
            contestId={contest.id} 
            prizePool={contest.prizePool} 
            contestTitle={contest.title}
            limit={20}
            onPrizeDistributed={handlePrizeDistributed}
            allowDistribution={!isActive}
          />
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ContestCard; 