import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import MainLayout from '@/components/layout/MainLayout';
import QuizInterface from '@/components/contests/QuizInterface';
import QuizLeaderboard from '@/components/contests/QuizLeaderboard';
import { Contest, getContestById } from '@/services/ContestService';
import { useWeb3 } from '@/contexts/PrivyWeb3Context';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Trophy, AlertCircle } from 'lucide-react';

interface ContestQuizPageProps {
  leaderboardOnly?: boolean;
}

const ContestQuizPage: React.FC<ContestQuizPageProps> = ({ leaderboardOnly = false }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { contestId } = useParams();
  const { user } = useWeb3();
  const [contest, setContest] = useState<Contest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    // Get contest data from location state or from contestId param
    const contestData = location.state?.contest;
    
    const loadContest = async () => {
      setLoading(true);
      setError(null);
      
      try {
        if (contestData && contestData.id) {
          console.log("ContestQuizPage - Loading contest from state:", contestData.id);
          setContest(contestData);
        } else if (contestId) {
          console.log("ContestQuizPage - Loading contest by ID:", contestId);
          const loadedContest = await getContestById(contestId);
          if (loadedContest && loadedContest.id) {
            setContest(loadedContest);
          } else {
            throw new Error("Contest not found or invalid");
          }
        } else {
          throw new Error("No contest information provided");
        }
      } catch (error) {
        console.error("Error loading contest:", error);
        setError("Failed to load contest information");
        toast.error("Error loading quiz", {
          description: "Missing or invalid contest information. Please try again."
        });
        
        // Redirect back to contests page after a short delay
        setTimeout(() => {
          navigate('/contests');
        }, 1500);
      } finally {
        setLoading(false);
      }
    };
    
    loadContest();
  }, [location.state, contestId, navigate]);

  // Verify user is logged in
  useEffect(() => {
    if (!user && !leaderboardOnly) {
      toast.error("Authentication required", {
        description: "Please log in to participate in contests"
      });
      navigate('/contests');
    }
  }, [user, navigate, leaderboardOnly]);

  const handleQuizComplete = () => {
    console.log("Quiz completed, navigating to contests page");
    toast.success("Quiz completed successfully!");
    navigate('/contests');
  };

  const handleClose = () => {
    navigate('/contests');
  };

  // Show loading state
  if (loading) {
    return (
      <MainLayout>
        <div className="container py-12 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-purple mx-auto mb-4"></div>
          <p className="text-gray-400">Loading {leaderboardOnly ? 'leaderboard' : 'quiz'}...</p>
        </div>
      </MainLayout>
    );
  }

  // Show error state if contest wasn't found or is invalid
  if (!contest || !contest.id || error) {
    return (
      <MainLayout>
        <div className="container py-12 text-center">
          <div className="flex items-center justify-center mb-4">
            <AlertCircle className="h-10 w-10 text-red-500" />
          </div>
          <p className="text-red-400 mb-2">{error || "Contest not found or invalid. Please try again."}</p>
          <p className="text-gray-400 mb-4">Contest ID: {contestId || "Not provided"}</p>
          <Button 
            className="mt-4"
            onClick={() => navigate('/contests')}
          >
            Back to Contests
          </Button>
        </div>
      </MainLayout>
    );
  }

  // Render just the leaderboard if leaderboardOnly is true
  if (leaderboardOnly) {
    return (
      <MainLayout>
        <div className="container py-8">
          <Button 
            variant="outline" 
            className="mb-4" 
            onClick={() => navigate('/contests')}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Contests
          </Button>
          
          <div className="mb-6">
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Trophy className="h-5 w-5 text-yellow-500" />
              {contest.title} - Leaderboard
            </h1>
            <p className="text-gray-400 mt-1">{contest.description}</p>
          </div>
          
          <div className="bg-gray-800/50 p-6 rounded-lg shadow-lg">
            <QuizLeaderboard contestId={contest.id} limit={30} />
          </div>
        </div>
      </MainLayout>
    );
  }

  // Final validation before rendering the quiz interface
  const isValidContest = contest && 
                        contest.id && 
                        contest.title && 
                        contest.contestType && 
                        (contest.contestType === 'coding' || contest.contestType === 'video' || contest.contestType === 'other');
  
  if (!isValidContest) {
    return (
      <MainLayout>
        <div className="container py-12 text-center">
          <div className="flex items-center justify-center mb-4">
            <AlertCircle className="h-10 w-10 text-amber-500" />
          </div>
          <p className="text-amber-400 mb-2">Invalid contest configuration.</p>
          <p className="text-gray-400 mb-4">The contest may be missing required information.</p>
          <Button 
            className="mt-4"
            onClick={() => navigate('/contests')}
          >
            Back to Contests
          </Button>
        </div>
      </MainLayout>
    );
  }

  // Render the quiz interface with valid contest data
  return (
    <MainLayout>
      <div className="container py-8">
        <Button 
          variant="outline" 
          className="mb-6" 
          onClick={handleClose}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Exit Quiz
        </Button>
        
        <div className="bg-gray-800/50 p-6 rounded-lg shadow-lg">
          <QuizInterface
            contest={contest}
            onComplete={handleQuizComplete}
            onClose={handleClose}
          />
        </div>
      </div>
    </MainLayout>
  );
};

export default ContestQuizPage; 