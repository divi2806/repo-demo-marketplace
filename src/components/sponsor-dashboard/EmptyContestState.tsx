import React from "react";
import { Trophy, Plus, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmptyContestStateProps {
  onCreateClick?: () => void;
  onCreateContest?: () => void;
}

const EmptyContestState = ({ onCreateClick, onCreateContest }: EmptyContestStateProps) => {
  // Use onCreateClick or onCreateContest, whichever is provided
  const handleClick = onCreateClick || onCreateContest;
  
  return (
    <div className="text-center py-20 px-6 bg-gradient-to-b from-brand-dark-lighter to-transparent rounded-xl border border-brand-purple/20 shadow-lg max-w-3xl mx-auto">
      <div className="relative mb-8 mx-auto w-24 h-24">
        {/* Trophy glow effect */}
        <div className="absolute inset-0 bg-gradient-to-br from-yellow-300/20 to-amber-500/20 blur-xl rounded-full"></div>
        
        {/* Trophy icon container */}
        <div className="relative bg-gradient-to-br from-brand-purple/30 to-brand-purple-dark/30 w-full h-full rounded-full flex items-center justify-center border border-brand-purple/40">
          <div className="absolute inset-0 rounded-full bg-gradient-to-br from-yellow-300/20 to-amber-500/20 opacity-50"></div>
          <Trophy className="h-12 w-12 text-yellow-300" />
        </div>
        
        {/* Small crown at the top */}
        <div className="absolute -top-2 left-1/2 transform -translate-x-1/2 bg-gradient-to-br from-yellow-300 to-amber-500 p-1.5 rounded-full">
          <Crown className="h-3 w-3 text-black" />
        </div>
      </div>
      
      <h3 className="text-2xl font-bold mb-3 bg-gradient-to-r from-brand-purple to-brand-purple-dark text-transparent bg-clip-text">
        No Contests Yet
      </h3>
      
      <p className="text-gray-400 max-w-md mx-auto mb-8">
        You haven't created any contests yet. Start by creating your first contest to engage with the community.
      </p>
      
      <Button 
        className="purple-gradient px-6 py-6" 
        onClick={handleClick}
      >
        <Plus className="mr-2 h-5 w-5" />
        Create Your First Contest
      </Button>
    </div>
  );
};

export default EmptyContestState; 