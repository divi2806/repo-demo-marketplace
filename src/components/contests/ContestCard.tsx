import React, { useEffect, useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy, Users, Calendar, Coins, InfoIcon, Sparkles, Play, CheckCircle } from "lucide-react";
import ContestDetailsDialog from "./ContestDetailsDialog";

export type ContestCategory = "coding" | "finance" | "productivity" | "learning";
export type ContestDifficulty = "beginner" | "intermediate" | "advanced";

interface ContestCardProps {
  id: string;
  title: string;
  description: string;
  category: ContestCategory;
  entryFee: number;
  prizePool: number;
  participants: number;
  endDate: string;
  featured?: boolean;
  sponsorId?: string;
  sponsorName?: string;
  difficulty?: ContestDifficulty;
  judges?: Array<{name: string, avatar: string, role: string}>;
  hasJoined?: boolean;
  hasCompleted?: boolean;
  onEnterContest: (contestId: string) => void;
}

const ContestCard: React.FC<ContestCardProps> = ({
  id,
  title,
  description,
  category,
  entryFee,
  prizePool,
  participants,
  endDate,
  featured = false,
  sponsorId,
  sponsorName,
  difficulty,
  judges,
  hasJoined = false,
  hasCompleted = false,
  onEnterContest,
}) => {
  const [detailsOpen, setDetailsOpen] = useState(false);
  
  const categoryColors: Record<ContestCategory, string> = {
    coding: "bg-blue-500",
    finance: "bg-green-500",
    productivity: "bg-purple-500",
    learning: "bg-amber-500",
  };
  
  // Ensure judges is always defined as an array
  const processedJudges = Array.isArray(judges) ? judges : [];
  
  const contest = {
    id,
    title,
    description,
    category,
    entryFee,
    prizePool,
    participants,
    endDate,
    featured,
    sponsorId: sponsorId || "",
    sponsorName: sponsorName || "",
    difficulty: (difficulty || "intermediate") as ContestDifficulty,
    judges: processedJudges,
  };

  useEffect(() => {
    console.log("Contest data in ContestCard:", contest);
    console.log("Judges in ContestCard:", processedJudges);
    console.log("Original judges prop:", judges);
    console.log("Type of judges:", typeof judges);
    console.log("Is judges array?", Array.isArray(judges));
    console.log("Has joined contest:", hasJoined);
    console.log("Has completed contest:", hasCompleted);
  }, [contest, judges, processedJudges, hasJoined, hasCompleted]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  return (
    <>
      <Card className={`overflow-hidden transition-all duration-300 hover:shadow-lg ${featured ? 'border-2 border-brand-purple purple-glow' : 'border-border'}`}>
        <div className={`h-2 ${categoryColors[category]}`} />
        <CardHeader>
          <div className="flex items-center justify-between">
            <Badge variant={featured ? "default" : "outline"} className={featured ? "bg-brand-purple" : ""}>
              {category.charAt(0).toUpperCase() + category.slice(1)}
            </Badge>
            {featured && <Badge className="bg-amber-500">Featured</Badge>}
          </div>
          <CardTitle className="text-xl mt-2">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
          {sponsorName && (
            <div className="text-xs text-gray-400 mt-1">
              Created by: <span className="text-brand-purple">{sponsorName}</span>
            </div>
          )}
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-500" />
              <div>
                <p className="text-sm text-muted-foreground">Prize Pool</p>
                <p className="font-medium">{prizePool} $TASK</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Coins className="h-4 w-4 text-brand-purple" />
              <div>
                <p className="text-sm text-muted-foreground">Entry Fee</p>
                <p className="font-medium">{entryFee} $TASK</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-500" />
              <div>
                <p className="text-sm text-muted-foreground">Participants</p>
                <p className="font-medium">{participants}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-red-400" />
              <div>
                <p className="text-sm text-muted-foreground">Ends</p>
                <p className="font-medium">{formatDate(endDate)}</p>
              </div>
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex gap-2">
          <Button 
            variant="outline"
            size="icon"
            className="w-10 rounded-full flex-shrink-0"
            onClick={() => setDetailsOpen(true)}
          >
            <InfoIcon className="h-4 w-4" />
          </Button>
          <Button 
            className={`w-full ${hasCompleted ? 'bg-green-600 hover:bg-green-700' : 'purple-gradient'}`}
            onClick={() => onEnterContest(id)}
          >
            {hasCompleted ? (
              <>
                <CheckCircle className="h-4 w-4 mr-2" />
                Contest Completed
              </>
            ) : hasJoined ? (
              <>
                <Play className="h-4 w-4 mr-2" />
                Continue Contest
              </>
            ) : (
              <>
                Enter Contest
              </>
            )}
          </Button>
        </CardFooter>
      </Card>
      
      <ContestDetailsDialog
        contest={contest}
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
      />
    </>
  );
};

export default ContestCard;
