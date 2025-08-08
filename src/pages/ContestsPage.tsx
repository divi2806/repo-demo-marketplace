import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import MainLayout from "@/components/layout/MainLayout";
import ContestCard, { ContestCategory, ContestDifficulty } from "@/components/contests/ContestCard";
import ContestFilters from "@/components/contests/ContestFilters";
import ContestJoinModal from "@/components/contests/ContestJoinModal";
import { mockContests } from "@/lib/mockContests";
import { toast } from "sonner";
import { Trophy, Plus } from "lucide-react";
import { useWeb3 } from "@/contexts/PrivyWeb3Context";
import ContestService, { Contest, hasUserEnteredContest, getUserContestScore } from "@/services/ContestService";
import { Button } from "@/components/ui/button";
import { getUser } from "@/services/firebase";
import { User } from "@/types";

const ContestsPage = () => {
  const { user, isConnected } = useWeb3();
  const navigate = useNavigate();
  const [contests, setContests] = useState<Contest[]>([]);
  const [filteredContests, setFilteredContests] = useState<Contest[]>([]);
  const [selectedContest, setSelectedContest] = useState<Contest | null>(null);
  const [contestSponsors, setContestSponsors] = useState<Record<string, string>>({});
  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [joinedContests, setJoinedContests] = useState<Record<string, boolean>>({});
  const [completedContests, setCompletedContests] = useState<Record<string, boolean>>({});
  const [selectedCategory, setSelectedCategory] = useState<ContestCategory | "all">("all");
  const [selectedDifficulty, setSelectedDifficulty] = useState<ContestDifficulty | "all">("all");

  // Fetch contests from Firebase
  useEffect(() => {
    const loadContests = async () => {
      setLoading(true);
      try {
        const contestsData = await ContestService.getContests();
        console.log("Loaded contests data:", contestsData);
        
        // Check for judges data specifically
        contestsData.forEach(contest => {
          console.log(`Contest ${contest.id} judges:`, contest.judges);
          // Log the type and structure
          console.log(`Contest ${contest.id} judges type:`, typeof contest.judges);
          console.log(`Contest ${contest.id} judges is array:`, Array.isArray(contest.judges));
          
          // If it's not an array, try to fix it
          if (!Array.isArray(contest.judges) && contest.judges) {
            try {
              if (typeof contest.judges === 'string') {
                console.log(`Attempting to parse judges string for contest ${contest.id}`);
                contest.judges = JSON.parse(contest.judges);
              } else {
                console.log(`Converting non-array judges to array for contest ${contest.id}`);
                contest.judges = [contest.judges].filter(Boolean);
              }
            } catch (e) {
              console.error(`Failed to fix judges data for contest ${contest.id}:`, e);
              // Ensure it's at least an empty array
              contest.judges = [];
            }
          } else if (!contest.judges) {
            console.log(`Setting empty judges array for contest ${contest.id}`);
            contest.judges = [];
          }
        });
        
        // Filter out expired contests automatically
        const currentDate = new Date();
        const activeContests = contestsData.filter(contest => {
          const endDate = new Date(contest.endDate);
          const isActive = endDate > currentDate;
          
          if (!isActive) {
            console.log(`Filtering out expired contest: ${contest.title} (ended: ${contest.endDate})`);
          }
          
          return isActive;
        });
        
        console.log(`Filtered ${contestsData.length} contests to ${activeContests.length} active contests`);
        
        // Check which contests the user has joined (before sorting)
        let joinedMap: Record<string, boolean> = {};
        let completedMap: Record<string, boolean> = {};
        
        if (user) {
          // Use Promise.all to run all checks in parallel
          await Promise.all(activeContests.map(async (contest) => {
            try {
              const hasJoined = await hasUserEnteredContest(user.id, contest.id);
              joinedMap[contest.id] = hasJoined;
              
              // If user has joined, check if they've completed the contest
              if (hasJoined) {
                const score = await getUserContestScore(user.id, contest.id);
                completedMap[contest.id] = score !== null;
              }
            } catch (error) {
              console.error(`Error checking contest ${contest.id} status:`, error);
            }
          }));
          
          setJoinedContests(joinedMap);
          setCompletedContests(completedMap);
        }
        
        // Sort contests: joined contests first, then featured, then by date (newest first)
        const sortedContests = [...activeContests].sort((a, b) => {
          // First priority: User has joined
          const aJoined = user ? joinedMap[a.id] : false;
          const bJoined = user ? joinedMap[b.id] : false;
          
          if (aJoined && !bJoined) return -1;
          if (!aJoined && bJoined) return 1;
          
          // Second priority: Featured contests
          if (a.featured && !b.featured) return -1;
          if (!a.featured && b.featured) return 1;
          
          // Third priority: Sort by date (newest first)
          return new Date(b.endDate).getTime() - new Date(a.endDate).getTime();
        });
        
        setContests(sortedContests);
        setFilteredContests(sortedContests);
        
        // Get all sponsor IDs from contests
        const sponsorIds = activeContests
          .filter(contest => contest.sponsorId)
          .map(contest => contest.sponsorId as string);
        
        // Fetch sponsor usernames
        if (sponsorIds.length > 0) {
          const uniqueIds = [...new Set(sponsorIds)];
          const sponsorUsernames: Record<string, string> = {};
          
          await Promise.all(
            uniqueIds.map(async (id) => {
              try {
                const sponsorUser = await getUser(id);
                if (sponsorUser) {
                  sponsorUsernames[id] = sponsorUser.username || `User-${id.substring(0, 6)}`;
                }
              } catch (error) {
                console.error(`Error fetching user ${id}:`, error);
              }
            })
          );
          
          setContestSponsors(sponsorUsernames);
        }
        
      } catch (error) {
        console.error("Error loading contests:", error);
        toast.error("Failed to load contests");
        
        // Absolute fallback to mock data if everything else fails
        setContests(mockContests as Contest[]);
        setFilteredContests(mockContests as Contest[]);
      } finally {
        setLoading(false);
      }
    };

    loadContests();
  }, [user]);

  const handleFilterChange = (filters: {
    category: string;
    sortBy: string;
    minPrize: number | null;
    maxEntryFee: number | null;
    searchQuery: string;
  }) => {
    let filtered = [...contests];

    // Apply category filter
    if (filters.category !== "all") {
      filtered = filtered.filter(contest => contest.category === filters.category);
    }

    // Apply min prize filter
    if (filters.minPrize !== null) {
      filtered = filtered.filter(contest => contest.prizePool >= filters.minPrize!);
    }

    // Apply max entry fee filter
    if (filters.maxEntryFee !== null) {
      filtered = filtered.filter(contest => contest.entryFee <= filters.maxEntryFee!);
    }

    // Apply search query
    if (filters.searchQuery) {
      const query = filters.searchQuery.toLowerCase();
      filtered = filtered.filter(
        contest =>
          contest.title.toLowerCase().includes(query) ||
          contest.description.toLowerCase().includes(query)
      );
    }

    // Apply sorting while maintaining joined contests priority
    switch (filters.sortBy) {
      case "endingSoon":
        filtered.sort((a, b) => {
          // First priority: User has joined
          const aJoined = user ? joinedContests[a.id] : false;
          const bJoined = user ? joinedContests[b.id] : false;
          
          if (aJoined && !bJoined) return -1;
          if (!aJoined && bJoined) return 1;
          
          // Then sort by ending soon
          return new Date(a.endDate).getTime() - new Date(b.endDate).getTime();
        });
        break;
      case "mostParticipants":
        filtered.sort((a, b) => {
          // First priority: User has joined
          const aJoined = user ? joinedContests[a.id] : false;
          const bJoined = user ? joinedContests[b.id] : false;
          
          if (aJoined && !bJoined) return -1;
          if (!aJoined && bJoined) return 1;
          
          // Then sort by most participants
          return b.participants - a.participants;
        });
        break;
      case "highestPrize":
        filtered.sort((a, b) => {
          // First priority: User has joined
          const aJoined = user ? joinedContests[a.id] : false;
          const bJoined = user ? joinedContests[b.id] : false;
          
          if (aJoined && !bJoined) return -1;
          if (!aJoined && bJoined) return 1;
          
          // Then sort by highest prize
          return b.prizePool - a.prizePool;
        });
        break;
      case "lowestEntry":
        filtered.sort((a, b) => {
          // First priority: User has joined
          const aJoined = user ? joinedContests[a.id] : false;
          const bJoined = user ? joinedContests[b.id] : false;
          
          if (aJoined && !bJoined) return -1;
          if (!aJoined && bJoined) return 1;
          
          // Then sort by lowest entry fee
          return a.entryFee - b.entryFee;
        });
        break;
      default:
        // Default sorting: joined first, then featured, then by date
        filtered.sort((a, b) => {
          // First priority: User has joined
          const aJoined = user ? joinedContests[a.id] : false;
          const bJoined = user ? joinedContests[b.id] : false;
          
          if (aJoined && !bJoined) return -1;
          if (!aJoined && bJoined) return 1;
          
          // Second priority: Featured contests
          if (a.featured && !b.featured) return -1;
          if (!a.featured && b.featured) return 1;
          
          // Third priority: Sort by date (newest first)
          return new Date(b.endDate).getTime() - new Date(a.endDate).getTime();
        });
        break;
    }

    setFilteredContests(filtered);
  };

  const handleEnterContest = (contestId: string) => {
    if (!user) {
      toast.error("Please connect your wallet to enter contests");
      return;
    }

    const contest = contests.find(c => c.id === contestId);
    if (contest) {
      setSelectedContest(contest);
      setJoinModalOpen(true);
    }
  };

  const handleJoinContest = async (contestId: string) => {
    try {
      // Refresh contests list to update participant count
      const refreshedContests = await ContestService.getContests();
      setContests(refreshedContests);
      
      // Re-apply filters
      handleFilterChange({
        category: "all",
        sortBy: "endingSoon",
        minPrize: null,
        maxEntryFee: null,
        searchQuery: ""
      });
      
      return Promise.resolve();
    } catch (error) {
      console.error("Error refreshing contests:", error);
      return Promise.reject(error);
    }
  };
  
  const handleCreateContest = () => {
    if (!isConnected) {
      toast.error("Please connect your wallet first");
      return;
    }
    
    if (user?.role !== "sponsor") {
      toast.error("Only sponsors can create contests");
      return;
    }
    
    navigate("/sponsor");
  };

  // Check if user has joined a specific contest
  const hasJoinedContest = (contestId: string) => {
    return joinedContests[contestId] || false;
  };
  
  // Check if user has completed a specific contest
  const hasCompletedContest = (contestId: string) => {
    return completedContests[contestId] || false;
  };

  // Get featured contests
  const featuredContests = filteredContests.filter(contest => contest.featured);
  const regularContests = filteredContests.filter(contest => !contest.featured);
  
  // Get joined and non-joined contests for better organization
  const myContests = filteredContests.filter(contest => hasJoinedContest(contest.id));
  const availableContests = filteredContests.filter(contest => !hasJoinedContest(contest.id));

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8">
        {/* Hero section */}
        <div className="text-center mb-10">
          <div className="flex items-center justify-center mb-4">
            <div className="bg-gradient-to-r from-brand-purple to-brand-purple-dark p-3 rounded-full">
              <Trophy className="h-8 w-8 text-white" />
            </div>
          </div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-brand-purple to-brand-purple-dark text-transparent bg-clip-text">
            Contests & Challenges
          </h1>
          <p className="mt-4 text-lg text-gray-400 max-w-2xl mx-auto">
            Compete in interactive challenges, showcase your skills, and win $LOKA tokens.
            Enter contests by staking tokens and earn from the prize pool!
          </p>
          
          {user?.role === "sponsor" && (
            <Button
              className="mt-6 purple-gradient"
              onClick={handleCreateContest}
            >
              <Plus className="mr-2 h-4 w-4" />
              Create a Contest
            </Button>
          )}
        </div>

        {/* Filters */}
        <ContestFilters onFilterChange={handleFilterChange} />

        {loading ? (
          <div className="py-32 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-purple mx-auto mb-4"></div>
            <p className="text-gray-400">Loading contests...</p>
          </div>
        ) : (
          <>
            {/* My Contests - Show joined contests at the top */}
            {user && myContests.length > 0 && (
              <div className="mb-10">
                <h2 className="text-2xl font-bold mb-4 flex items-center">
                  <span className="text-green-400 mr-2">👤</span> My Contests
                  <span className="ml-2 text-sm bg-green-500/20 text-green-400 px-2 py-1 rounded-full">
                    {myContests.length}
                  </span>
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {myContests.map((contest) => {
                    // Ensure judges is always an array
                    const contestJudges = Array.isArray(contest.judges) ? contest.judges : [];
                    const hasJoined = hasJoinedContest(contest.id);
                    const hasCompleted = hasCompletedContest(contest.id);
                    
                    return (
                      <ContestCard
                        key={contest.id}
                        id={contest.id}
                        title={contest.title}
                        description={contest.description}
                        category={contest.category as ContestCategory}
                        entryFee={contest.entryFee}
                        prizePool={contest.prizePool}
                        participants={contest.participants}
                        endDate={contest.endDate}
                        featured={contest.featured}
                        difficulty={contest.difficulty as ContestDifficulty}
                        sponsorName={contest.sponsorId ? contestSponsors[contest.sponsorId] : undefined}
                        sponsorId={contest.sponsorId}
                        judges={contestJudges}
                        onEnterContest={handleEnterContest}
                        hasJoined={hasJoined}
                        hasCompleted={hasCompleted}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {/* Featured contests - Only show non-joined featured contests */}
            {availableContests.filter(contest => contest.featured).length > 0 && (
              <div className="mb-10">
                <h2 className="text-2xl font-bold mb-4 flex items-center">
                  <span className="text-yellow-400 mr-2">★</span> Featured Contests
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {availableContests.filter(contest => contest.featured).map((contest) => {
                    // Ensure judges is always an array
                    const contestJudges = Array.isArray(contest.judges) ? contest.judges : [];
                    const hasJoined = hasJoinedContest(contest.id);
                    const hasCompleted = hasCompletedContest(contest.id);
                    
                    return (
                      <ContestCard
                        key={contest.id}
                        id={contest.id}
                        title={contest.title}
                        description={contest.description}
                        category={contest.category as ContestCategory}
                        entryFee={contest.entryFee}
                        prizePool={contest.prizePool}
                        participants={contest.participants}
                        endDate={contest.endDate}
                        featured={contest.featured}
                        difficulty={contest.difficulty as ContestDifficulty}
                        sponsorName={contest.sponsorId ? contestSponsors[contest.sponsorId] : undefined}
                        sponsorId={contest.sponsorId}
                        judges={contestJudges}
                        onEnterContest={handleEnterContest}
                        hasJoined={hasJoined}
                        hasCompleted={hasCompleted}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {/* All available contests - Only show non-joined, non-featured contests */}
            <div className="mb-10">
              <h2 className="text-2xl font-bold mb-4">
                {user && myContests.length > 0 ? "Other Available Contests" : "All Contests"}
              </h2>
              {availableContests.filter(contest => !contest.featured).length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {availableContests.filter(contest => !contest.featured).map((contest) => {
                    // Ensure judges is always an array
                    const contestJudges = Array.isArray(contest.judges) ? contest.judges : [];
                    const hasJoined = hasJoinedContest(contest.id);
                    const hasCompleted = hasCompletedContest(contest.id);
                    
                    return (
                      <ContestCard
                        key={contest.id}
                        id={contest.id}
                        title={contest.title}
                        description={contest.description}
                        category={contest.category as ContestCategory}
                        entryFee={contest.entryFee}
                        prizePool={contest.prizePool}
                        participants={contest.participants}
                        endDate={contest.endDate}
                        featured={contest.featured}
                        difficulty={contest.difficulty as ContestDifficulty}
                        sponsorName={contest.sponsorId ? contestSponsors[contest.sponsorId] : undefined}
                        sponsorId={contest.sponsorId}
                        judges={contestJudges}
                        onEnterContest={handleEnterContest}
                        hasJoined={hasJoined}
                        hasCompleted={hasCompleted}
                      />
                    );
                  })}
                </div>
              ) : (
                <div className="py-16 text-center text-gray-500">
                  <p>{user && myContests.length > 0 ? "No other contests available." : "No contests found matching your filters."}</p>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Join Contest Modal */}
      <ContestJoinModal
        open={joinModalOpen}
        onOpenChange={setJoinModalOpen}
        contest={selectedContest}
        hasJoined={selectedContest ? hasJoinedContest(selectedContest.id) : false}
      />
    </MainLayout>
  );
};

export default ContestsPage;