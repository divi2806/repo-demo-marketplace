// components/leaderboard/UserDetailsDialog.tsx
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Trophy,
  Award,
  Clock,
  BookOpen,
  Code,
  Video,
  Calendar,
  Activity,
} from "lucide-react";
import { LeaderboardEntry, UserActivity } from "@/types";
import { shortenAddress } from "@/lib/web3Utils";
import { collection, query, where, getDocs, addDoc, getFirestore, doc, setDoc } from "firebase/firestore";
import firebaseService from "@/services/firebase";
import { generateDiverseActivities } from "@/services/leaderboardService";

// Collection reference for user details
const userDetailsCollection = collection(firebaseService.db, "userDetails");

// Helper function to sort activities by date (newest first)
const sortActivitiesByDate = (activities: UserActivity[]): UserActivity[] => {
  return [...activities].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
};

interface UserDetailsDialogProps {
  user: LeaderboardEntry | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const UserDetailsDialog = ({ user, open, onOpenChange }: UserDetailsDialogProps) => {
  const [userData, setUserData] = useState<{
    activities: UserActivity[];
  }>({
    activities: []
  });
  
  useEffect(() => {
    if (user && open) {
      // Fetch user details from Firestore
      const fetchUserDetails = async () => {
        try {
          // Check if we already have user details stored
          const q = query(userDetailsCollection, where("userId", "==", user.address));
          const querySnapshot = await getDocs(q);
          
          if (!querySnapshot.empty) {
            // User details exist, use them
            const docData = querySnapshot.docs[0];
            const data = docData.data();
            
            // Check if activities need to be regenerated (if they contain dates before June 1st, 2025)
            const needsUpdate = data.activities.some((activity: UserActivity) => {
              const activityDate = new Date(activity.date);
              const juneFirst2025 = new Date(2025, 5, 1); // Month is 0-indexed, so 5 = June
              return activityDate < juneFirst2025;
            });
            
            if (needsUpdate) {
              // Generate new activities only from June 1st, 2025
              const activities = generateDiverseActivities(user);
              
              // Update in Firestore with document ID
              await setDoc(doc(userDetailsCollection, docData.id), {
                userId: user.address,
                activities: activities,
                createdAt: data.createdAt || new Date().toISOString(),
                updatedAt: new Date().toISOString()
              });
              
              setUserData({ activities });
            } else {
              // Sort activities by date (newest first) before setting state
              const sortedActivities = sortActivitiesByDate(data.activities || []);
              setUserData({
                activities: sortedActivities
              });
            }
          } else {
            // Generate and store new user details
            const activities = generateDiverseActivities(user);
            
            // Store in Firestore
            await addDoc(userDetailsCollection, {
              userId: user.address,
              activities: activities,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            });
            
            setUserData({ activities });
          }
        } catch (error) {
          console.error("Error fetching user details:", error);
          // Fallback to generating activities
          const activities = generateDiverseActivities(user);
          setUserData({ activities });
        }
      };
      
      fetchUserDetails();
    }
  }, [user, open]);
  
  if (!user) return null;
  
  // Activity type icons - now matching the exact type values used in the activities
  const activityIcons = {
    leetcode: <Code className="h-4 w-4 text-blue-500" />,
    video: <Video className="h-4 w-4 text-red-500" />,
    course: <BookOpen className="h-4 w-4 text-green-500" />,
    contest: <Trophy className="h-4 w-4 text-yellow-500" />
  };
  
  // Format date to readable string
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl overflow-hidden p-0">
        <div className="h-3 bg-brand-purple" />
        <div className="p-6 max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16 border-2 border-brand-purple">
                  <AvatarImage src={user.avatarUrl} />
                  <AvatarFallback>{user.username?.[0] || "U"}</AvatarFallback>
                </Avatar>
                <div>
                  <DialogTitle className="text-2xl md:text-3xl mb-1">
                    {user.username || `user_${shortenAddress(user.address, 4)}`}
                  </DialogTitle>
                  <div className="text-gray-400">{shortenAddress(user.address)}</div>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge className="bg-brand-purple/20 text-brand-purple border-brand-purple/20">
                      Level {user.level}
                    </Badge>
                    <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/20">
                      {user.tasksCompleted} Tasks
                    </Badge>
                  </div>
                </div>
              </div>
              <div className="flex flex-col items-center justify-center bg-brand-purple/10 rounded-lg p-4 min-w-[150px]">
                <Award className="h-5 w-5 text-yellow-400 mb-1" />
                <div className="text-center">
                  <div className="text-2xl font-bold text-yellow-400">{user.tokensEarned}</div>
                  <div className="text-sm text-gray-500">$LOKA Tokens</div>
                </div>
              </div>
            </div>
          </DialogHeader>
          
          <div className="mt-8">
            <div>
              <h3 className="text-lg font-semibold mb-4 flex items-center">
                <Activity className="h-5 w-5 mr-2 text-brand-purple" />
                Recent Activities
              </h3>
              
              <div className="relative">
                <div className="absolute left-2.5 top-0 bottom-0 w-0.5 bg-brand-purple/20" />
                
                <div className="space-y-6">
                  {userData.activities.map((activity) => (
                    <div key={activity.id} className="relative pl-8">
                      <div className="absolute left-0 top-0 h-5 w-5 rounded-full bg-brand-purple border-2 border-brand-dark" />
                      
                      <div className="bg-brand-dark-lighter/20 p-4 rounded-lg">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2">
                            {activity.type && activityIcons[activity.type] ? activityIcons[activity.type] : <Clock className="h-4 w-4 text-gray-500" />}
                            <span className="font-medium">{activity.title || "Unknown Activity"}</span>
                          </div>
                          <div className="flex items-center text-yellow-400">
                            <Award className="h-4 w-4 mr-1" />
                            <span>+{activity.tokensEarned || 0}</span>
                          </div>
                        </div>
                        
                        <p className="text-sm text-gray-400 mb-2">{activity.description || "No description available"}</p>
                        
                        <div className="flex justify-between items-center text-xs text-gray-500">
                          <div className="flex items-center">
                            <Calendar className="h-3 w-3 mr-1" />
                            <span>{formatDate(activity.date)}</span>
                          </div>
                          
                          {activity.type === 'leetcode' && activity.details && (
                            <Badge className="bg-blue-500/10 text-blue-400 text-xs">
                              {activity.details.difficulty || "Unknown"}
                            </Badge>
                          )}
                          
                          {activity.type === 'video' && activity.details && (
                            <Badge className="bg-red-500/10 text-red-400 text-xs">
                              {activity.details.duration || "Unknown"}
                            </Badge>
                          )}
                          
                          {activity.type === 'course' && activity.details && (
                            <Badge className="bg-green-500/10 text-green-400 text-xs">
                              Course
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {userData.activities.length === 0 && (
                    <div className="text-center py-8 text-gray-400">
                      No activities found for this user
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default UserDetailsDialog;
