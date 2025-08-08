import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Link } from "react-router-dom";
import { 
  Edit, 
  Medal, 
  Sparkles, 
  Star, 
  Zap, 
  Rocket,
  Mail,
  Github,
  Globe,
  Crown,
  CircleDollarSign,
  CheckCircle2,
  Code,
  Video,
  GraduationCap,
  BarChart,
  X,
  Pencil,
  Trophy,
  Clock,
  Award,
  Check,
  Wallet,
  Copy,
  CheckCheck
} from "lucide-react";
import { usePrivy } from "@privy-io/react-auth";
import { shortenAddress, calculateLevelProgress, getStageEmoji, getStageColor, getRandomAvatarUrl } from "@/lib/web3Utils";
import UserInventory from "@/components/profile/UserInventory";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useWeb3 } from "@/contexts/PrivyWeb3Context";
import MainLayout from "@/components/layout/MainLayout";
import { useTasks } from "@/contexts/TaskContext";
import { Task } from "@/types";
import { toast } from "sonner";

// Helper function to format time in hours
const formatTime = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  
  if (hours === 0) {
    return `${remainingMinutes}m`;
  } else if (remainingMinutes === 0) {
    return `${hours}h`;
  } else {
    return `${hours}h ${remainingMinutes}m`;
  }
};

const UserProfile = () => {
  const navigate = useNavigate();
  const { isConnected, user, address, updateUsername, refreshUser, tokenBalance, fetchTokenBalance } = useWeb3();
  const { ready, authenticated, user: privyUser } = usePrivy();
  const [editingUsername, setEditingUsername] = useState(false);
  const [newUsername, setNewUsername] = useState(user?.username || "");
  const [showFullAddress, setShowFullAddress] = useState(false);
  const [copied, setCopied] = useState(false);
  const { tasks } = useTasks();
  
  // Task counts by type
  const [taskCounts, setTaskCounts] = useState({
    leetcode: 0,
    video: 0,
    course: 0
  });
  
  // Fetch token balance when component mounts
  useEffect(() => {
    if (isConnected) {
      fetchTokenBalance();
    }
  }, [isConnected, fetchTokenBalance]);
  
  // Calculate task counts by type
  useEffect(() => {
    if (tasks && tasks.length > 0) {
      const completedTasks = tasks.filter(task => 
        task.status === 'completed' || task.status === 'verified'
      );
      
      const counts = {
        leetcode: completedTasks.filter(task => task.type === 'leetcode').length,
        video: completedTasks.filter(task => task.type === 'video').length,
        course: completedTasks.filter(task => task.type === 'course').length
      };
      
      setTaskCounts(counts);
    }
  }, [tasks]);
  
  // Copy wallet address to clipboard
  const copyAddress = () => {
    if (address) {
      navigator.clipboard.writeText(address);
      setCopied(true);
      toast.success("Address copied to clipboard");
      
      // Reset copied state after 2 seconds
      setTimeout(() => {
        setCopied(false);
      }, 2000);
    }
  };
  
  // Redirect if not connected
  if (!isConnected || !user) {
    navigate("/");
    return null;
  }
  
  // Use avatarUrl from user object if available, otherwise generate a random one based on address
  const avatarUrl = user.avatarUrl || (address ? getRandomAvatarUrl(address) : undefined);
  
  const levelProgress = calculateLevelProgress(user.xp);
  const stageEmoji = getStageEmoji(user.stage);
  const stageColorClass = getStageColor(user.stage);
  
  const handleSaveUsername = () => {
    if (newUsername.trim()) {
      updateUsername(newUsername.trim());
    }
    setEditingUsername(false);
  };

  // Get stage icon
  const getStageIcon = (stage: string) => {
    switch (stage) {
      case "Spark": return <Sparkles className="h-5 w-5" />;
      case "Glow": return <Star className="h-5 w-5" />;
      case "Blaze": return <Zap className="h-5 w-5" />;
      case "Nova": return <Sparkles className="h-5 w-5" />;
      case "Orbit": return <Rocket className="h-5 w-5" />;
      default: return <Star className="h-5 w-5" />;
    }
  };
  
  // Calculate stats
  const statsData = [
    { label: "Tokens Earned", value: user.tokensEarned, icon: <Award className="h-5 w-5 text-yellow-400" /> },
    { label: "Tasks Completed", value: user.tasksCompleted, icon: <Check className="h-5 w-5 text-green-400" /> },
    { label: "Time Saved", value: `${user.timeSaved} hrs`, icon: <Clock className="h-5 w-5 text-blue-400" /> },
    { label: "Insight Value", value: `$${user.insightValue}`, icon: <CircleDollarSign className="h-5 w-5 text-pink-400" /> },
  ];

  // Get login method icon
  const getLoginMethodIcon = () => {
    if (!privyUser) return null;
    
    if (privyUser.google) {
      return <Mail className="h-4 w-4 text-red-400" />;
    } else if (privyUser.github) {
      return <Github className="h-4 w-4 text-purple-400" />;
    } else if (privyUser.email) {
      return <Mail className="h-4 w-4 text-blue-400" />;
    } else {
      return <Globe className="h-4 w-4 text-green-400" />;
    }
  };

  // Define the stages for the progress path
  const stages = [
    { name: "Spark", icon: <Sparkles className="h-4 w-4 text-white" />, color: "purple" },
    { name: "Glow", icon: <Star className="h-4 w-4 text-white" />, color: "blue" },
    { name: "Blaze", icon: <Zap className="h-4 w-4 text-white" />, color: "green" },
    { name: "Nova", icon: <Sparkles className="h-4 w-4 text-white" />, color: "yellow" },
    { name: "Orbit", icon: <Rocket className="h-4 w-4 text-white" />, color: "orange" }
  ];
  
  // Find current stage index
  const currentStageIndex = stages.findIndex(stage => stage.name === user.stage);

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Profile</h1>
          <p className="text-gray-400">Manage your profile and view your stats</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Profile Panel */}
          <div className="col-span-1">
            <div className="glass-card rounded-lg p-6 h-full">
              <div className="flex flex-col items-center">
                <div className="relative mb-4">
                  <div className="h-28 w-28 rounded-full overflow-hidden border-4 border-brand-purple/30">
                    <img 
                      src={avatarUrl} 
                      alt={user.username || address || "User"} 
                      className="h-full w-full object-cover"
                    />
                  </div>
                  {user.role === "sponsor" && (
                    <div className="absolute -top-2 -right-2 bg-gradient-to-r from-yellow-300 to-amber-500 rounded-full p-1.5">
                      <Crown className="h-5 w-5 text-black" />
                    </div>
                  )}
                </div>
                
                <div className="text-center mb-6">
                  {editingUsername ? (
                    <div className="flex items-center gap-2">
                      <Input
                        value={newUsername}
                        onChange={(e) => setNewUsername(e.target.value)}
                        className="bg-brand-dark-lighter border-brand-purple/30 text-center"
                        placeholder="Enter username"
                        maxLength={20}
                      />
                      <Button size="icon" variant="ghost" onClick={handleSaveUsername}>
                        <Check className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => setEditingUsername(false)}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-2">
                      <h2 className="text-xl font-bold">
                        {user.username || `user_${shortenAddress(address || "", 4)}`}
                      </h2>
                      <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => setEditingUsername(true)}>
                        <Pencil className="h-3 w-3" />
                      </Button>
                    </div>
                  )}
                  
                  {/* Wallet Address */}
                  <div className="flex items-center justify-center gap-1 text-sm text-gray-400 mt-1">
                    <Wallet className="h-3 w-3" />
                    <span className="font-mono">
                      {address ? (showFullAddress ? address : shortenAddress(address)) : ""}
                    </span>
                    {address && (
                      <>
                        <Button 
                          size="icon" 
                          variant="ghost" 
                          className="h-5 w-5 p-0.5" 
                          onClick={() => setShowFullAddress(!showFullAddress)}
                        >
                          {showFullAddress ? <X className="h-3 w-3" /> : <span className="text-xs">...</span>}
                        </Button>
                        <Button 
                          size="icon" 
                          variant="ghost" 
                          className="h-5 w-5 p-0.5" 
                          onClick={copyAddress}
                        >
                          {copied ? <CheckCheck className="h-3 w-3 text-green-400" /> : <Copy className="h-3 w-3" />}
                        </Button>
                      </>
                    )}
                  </div>
                  
                  <div className="flex items-center justify-center mt-2 gap-2">
                    <Badge variant="outline" className="bg-brand-dark-lighter border-brand-purple/30">
                      <Medal className="h-3 w-3 mr-1 text-brand-purple" />
                      Level {user.level}
                    </Badge>
                    
                    <Badge variant="outline" className={`bg-brand-dark-lighter border-${stageColorClass}/30`}>
                      <span className="mr-1">{stageEmoji}</span>
                      {user.stage}
                    </Badge>
                  </div>
                </div>
                
                <div className="w-full space-y-4">
                  <div>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-gray-400">XP Progress</span>
                      <span className="font-medium">{user.xp} XP</span>
                    </div>
                    <div className="w-full h-2 bg-brand-dark-lighter rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-brand-purple to-brand-purple-light" 
                        style={{ width: `${levelProgress}%` }}
                      ></div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-brand-dark-lighter rounded-lg p-3 text-center">
                      <div className="text-xl font-bold text-yellow-400">{tokenBalance}</div>
                      <div className="text-xs text-gray-400">$LOKA Balance</div>
                    </div>
                    <div className="bg-brand-dark-lighter rounded-lg p-3 text-center">
                      <div className="text-xl font-bold text-green-400">{user.tokensEarned}</div>
                      <div className="text-xs text-gray-400">Total Earned</div>
                    </div>
                  </div>
                  
                  <Button variant="outline" className="w-full" asChild>
                    <Link to="/dashboard">
                      <BarChart className="h-4 w-4 mr-2" />
                      View Dashboard
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
          
          {/* Stats and Progress */}
          <div className="col-span-1 md:col-span-2">
            <div className="glass-card rounded-lg p-6 h-full flex flex-col">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Trophy className="h-5 w-5 text-brand-purple" />
                Your Progress
              </h2>
              
              {/* Progress Path */}
              <div className="mb-8">
                <h3 className="text-lg font-medium mb-3">Progress Path</h3>
                <div className="relative flex items-center justify-between">
                  {/* Path line */}
                  <div className="absolute left-0 right-0 h-1 bg-gray-700 top-5"></div>
                  
                  {/* Stages */}
                  {stages.map((stage, index) => (
                    <StageNode 
                      key={stage.name}
                      stage={stage.name}
                      isActive={index === currentStageIndex}
                      isPast={index < currentStageIndex}
                      icon={stage.icon}
                      color={stage.color as "blue" | "green" | "orange" | "purple" | "yellow"}
                    />
                  ))}
                </div>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-brand-dark-lighter rounded-lg p-4 text-center">
                  <div className="flex justify-center mb-2">
                    <div className="h-10 w-10 rounded-full bg-blue-500/10 flex items-center justify-center">
                      <CheckCircle2 className="h-5 w-5 text-blue-400" />
                    </div>
                  </div>
                  <div className="text-lg font-bold">{user.tasksCompleted || 0}</div>
                  <div className="text-xs text-gray-400">Tasks Completed</div>
                </div>
                
                <div className="bg-brand-dark-lighter rounded-lg p-4 text-center">
                  <div className="flex justify-center mb-2">
                    <div className="h-10 w-10 rounded-full bg-purple-500/10 flex items-center justify-center">
                      <Code className="h-5 w-5 text-purple-400" />
                    </div>
                  </div>
                  <div className="text-lg font-bold">{taskCounts.leetcode || user.leetcodeSolved || 0}</div>
                  <div className="text-xs text-gray-400">LeetCode Tasks</div>
                </div>
                
                <div className="bg-brand-dark-lighter rounded-lg p-4 text-center">
                  <div className="flex justify-center mb-2">
                    <div className="h-10 w-10 rounded-full bg-green-500/10 flex items-center justify-center">
                      <Clock className="h-5 w-5 text-green-400" />
                    </div>
                  </div>
                  <div className="text-lg font-bold">{formatTime(user.timeSaved || 0)}</div>
                  <div className="text-xs text-gray-400">Time Saved</div>
                </div>
                
                <div className="bg-brand-dark-lighter rounded-lg p-4 text-center">
                  <div className="flex justify-center mb-2">
                    <div className="h-10 w-10 rounded-full bg-yellow-500/10 flex items-center justify-center">
                      <Video className="h-5 w-5 text-yellow-400" />
                    </div>
                  </div>
                  <div className="text-lg font-bold">{taskCounts.video || user.videosWatched || 0}</div>
                  <div className="text-xs text-gray-400">Video Tasks</div>
                </div>
                
                <div className="bg-brand-dark-lighter rounded-lg p-4 text-center">
                  <div className="flex justify-center mb-2">
                    <div className="h-10 w-10 rounded-full bg-pink-500/10 flex items-center justify-center">
                      <GraduationCap className="h-5 w-5 text-pink-400" />
                    </div>
                  </div>
                  <div className="text-lg font-bold">{taskCounts.course || user.coursesCompleted || 0}</div>
                  <div className="text-xs text-gray-400">Course Tasks</div>
                </div>
                
                <div className="bg-brand-dark-lighter rounded-lg p-4 text-center">
                  <div className="flex justify-center mb-2">
                    <div className="h-10 w-10 rounded-full bg-red-500/10 flex items-center justify-center">
                      <Award className="h-5 w-5 text-red-400" />
                    </div>
                  </div>
                  <div className="text-lg font-bold">{user.tokensEarned || 0}</div>
                  <div className="text-xs text-gray-400">Tokens Earned</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {/* User Inventory Section */}
        <div className="mt-8">
          <UserInventory onRefresh={refreshUser} />
        </div>
      </div>
    </MainLayout>
  );
};

interface StageNodeProps {
  stage: string;
  isActive: boolean;
  isPast: boolean;
  icon: React.ReactNode;
  color: "blue" | "green" | "orange" | "purple" | "yellow";
}

const StageNode = ({ stage, isActive, isPast, icon, color }: StageNodeProps) => {
  let bgColorClass = "bg-brand-dark-lighter";
  let borderColorClass = "border-gray-700";
  let textColorClass = "text-gray-500";
  
  if (isActive) {
    switch (color) {
      case "blue": 
        bgColorClass = "bg-blue-500";
        borderColorClass = "border-blue-400";
        textColorClass = "text-blue-500";
        break;
      case "green": 
        bgColorClass = "bg-green-500";
        borderColorClass = "border-green-400";
        textColorClass = "text-green-500";
        break;
      case "orange": 
        bgColorClass = "bg-orange-500";
        borderColorClass = "border-orange-400";
        textColorClass = "text-orange-500";
        break;
      case "purple": 
        bgColorClass = "bg-purple-500";
        borderColorClass = "border-purple-400";
        textColorClass = "text-purple-500";
        break;
      case "yellow": 
        bgColorClass = "bg-yellow-500";
        borderColorClass = "border-yellow-400";
        textColorClass = "text-yellow-500";
        break;
    }
  } else if (isPast) {
    bgColorClass = "bg-gray-600";
    borderColorClass = "border-gray-500";
    textColorClass = "text-gray-400";
  }
  
  return (
    <div className="flex flex-col items-center">
      <div className={`h-10 w-10 rounded-full ${bgColorClass} border-2 ${borderColorClass} flex items-center justify-center z-10`}>
        {icon}
      </div>
      <div className={`mt-2 text-sm font-medium ${textColorClass}`}>{stage}</div>
    </div>
  );
};

export default UserProfile;