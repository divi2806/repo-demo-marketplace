import React, { useState, useEffect } from 'react';
import { collection, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore';
import firebaseService from '@/services/firebase';
import { LeaderboardEntry } from '@/services/quiz-service';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Trophy, Clock, Medal } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

interface QuizLeaderboardProps {
  contestId: string;
  limit?: number;
}

const QuizLeaderboard: React.FC<QuizLeaderboardProps> = ({ contestId, limit: entryLimit = 10 }) => {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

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

  if (loading) {
    return (
      <div className="space-y-4">
        {Array(5).fill(0).map((_, i) => (
          <div key={i} className="flex items-center gap-4">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-[200px]" />
              <Skeleton className="h-4 w-[160px]" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="text-center py-8">
        <Trophy className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-400">No entries yet. Be the first to complete this quiz!</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {entries.map((entry, index) => (
        <div 
          key={entry.id} 
          className={`flex items-center p-4 rounded-lg ${
            index === 0 ? 'bg-yellow-500/10 border border-yellow-500/20' : 
            index === 1 ? 'bg-gray-400/10 border border-gray-400/20' : 
            index === 2 ? 'bg-amber-600/10 border border-amber-600/20' : 
            'bg-gray-800/40'
          }`}
        >
          <div className="flex items-center justify-center w-8 h-8 rounded-full mr-4">
            {index === 0 ? (
              <Trophy className="h-5 w-5 text-yellow-500" />
            ) : index === 1 ? (
              <Medal className="h-5 w-5 text-gray-400" />
            ) : index === 2 ? (
              <Medal className="h-5 w-5 text-amber-600" />
            ) : (
              <span className="text-gray-400">{index + 1}</span>
            )}
          </div>
          
          <Avatar className="h-10 w-10 mr-4">
            <AvatarImage src={entry.avatarUrl} alt={entry.username} />
            <AvatarFallback>{entry.username.substring(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
          
          <div className="flex-1">
            <p className="font-medium">{entry.username}</p>
            <div className="flex items-center text-sm text-gray-400">
              <span className="mr-4">Score: {entry.score}%</span>
              <div className="flex items-center">
                <Clock className="h-3 w-3 mr-1" />
                <span>{formatTime(entry.timeSpent)}</span>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default QuizLeaderboard; 