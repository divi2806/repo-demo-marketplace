import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  PlusCircle, 
  Award, 
  Check, 
  X, 
  AlertCircle, 
  BookOpen, 
  Code, 
  Play,
  ExternalLink,
  ChevronRight,
  Twitter,
  Linkedin,
  Instagram,
  Share2,
  Coins,
  Loader2,
  Plus,
  CheckCircle2
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useWeb3 } from "@/contexts/PrivyWeb3Context";
import { useTasks } from "@/contexts/TaskContext";
import { verifyLeetcode } from "@/lib/mockData";
import { calculateLevelProgress, getStageEmoji, getStageColor } from "@/lib/web3Utils";
import { calculateTaskReward, getRewardRange, estimateTaskComplexity } from "@/lib/rewardUtils";
import { Task } from "@/types";
import { Link } from "react-router-dom";
import TaskQuiz from "@/components/quiz/TaskQuiz";
import ErrorDialog from "@/components/ui/error-dialog";

import MainLayout from "@/components/layout/MainLayout";
import RewardStats from "@/components/rewards/RewardStats";
import BuyTokensDialog from "@/components/tokens/BuyTokensDialog";

// Define the TaskTypeIcon component here, before it's used
const TaskTypeIcon = ({ type }: { type: string }) => {
  switch (type) {
    case 'leetcode':
      return (
        <div className="w-8 h-8 rounded-md bg-blue-500/20 flex items-center justify-center">
          <Code className="h-4 w-4 text-blue-500" />
        </div>
      );
    case 'course':
      return (
        <div className="w-8 h-8 rounded-md bg-green-500/20 flex items-center justify-center">
          <BookOpen className="h-4 w-4 text-green-500" />
        </div>
      );
    case 'video':
      return (
        <div className="w-8 h-8 rounded-md bg-red-500/20 flex items-center justify-center">
          <Play className="h-4 w-4 text-red-500" />
        </div>
      );
    default:
      return (
        <div className="w-8 h-8 rounded-md bg-yellow-500/20 flex items-center justify-center">
          <AlertCircle className="h-4 w-4 text-yellow-500" />
        </div>
      );
  }
};

const Dashboard = () => {
  const navigate = useNavigate();
  const { isConnected, user, refreshUser, fetchTokenBalance, tokenBalance, address } = useWeb3();
  const { tasks, loading, addTask, completeTask, verifyTaskCompletion, deleteTask, getTaskTransactionLink } = useTasks();
  
  const [addTaskDialogOpen, setAddTaskDialogOpen] = useState(false);
  const [verifyLeetcodeDialogOpen, setVerifyLeetcodeDialogOpen] = useState(false);
  const [verificationUsername, setVerificationUsername] = useState("");
  const [verifyingLeetcode, setVerifyingLeetcode] = useState(false);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [achievementToShare, setAchievementToShare] = useState<{
    title: string, 
    reward: number, 
    xpReward: number,
    transactionHash?: string
  }>({
    title: "",
    reward: 0,
    xpReward: 0
  });
  const [quizDialogOpen, setQuizDialogOpen] = useState(false);
  const [currentQuizTask, setCurrentQuizTask] = useState<Task | null>(null);
  
  const [newTask, setNewTask] = useState<{
    title: string;
    description: string;
    type: "leetcode" | "course" | "video";
    url: string;
  }>({
    title: "",
    description: "",
    type: "leetcode",
    url: ""
  });
  
  // Add state for error dialogs
  const [errorDialogOpen, setErrorDialogOpen] = useState(false);
  const [errorInfo, setErrorInfo] = useState({
    title: '',
    description: '',
    errorType: 'general' as 'duplicate' | 'timeout' | 'account' | 'general' | 'validation'
  });
  
  // Add state for task creation loading
  const [creatingTask, setCreatingTask] = useState(false);
  const [taskCreationStatus, setTaskCreationStatus] = useState('');
  
  const [buyTokensDialogOpen, setBuyTokensDialogOpen] = useState(false);
  
  // Get URL placeholder based on the selected task type
  const getUrlPlaceholder = (taskType: string) => {
    switch(taskType) {
      case "leetcode":
        return "https://leetcode.com/problems/contains-duplicate/";
      case "course":
        return "https://www.coursera.org/learn/machine-learning";
      case "video":
        return "https://www.youtube.com/watch?v=exampleId";
      default:
        return "https://example.com";
    }
  };
  
  // Get title placeholder based on the selected task type
  const getTitlePlaceholder = (taskType: string) => {
    switch(taskType) {
      case "leetcode":
        return "Solve LeetCode problem #217 - Contains Duplicate";
      case "course":
        return "Complete Machine Learning Fundamentals course";
      case "video":
        return "Watch System Design Interview video";
      default:
        return "Complete task";
    }
  };
  
  // Get description placeholder based on the selected task type
  const getDescriptionPlaceholder = (taskType: string) => {
    switch(taskType) {
      case "leetcode":
        return "Solve this array-based problem to practice hash set implementation";
      case "course":
        return "Complete all modules and quizzes in this foundational ML course";
      case "video":
        return "Learn best practices for system design by watching this tutorial";
      default:
        return "Add some details about your task...";
    }
  };
  
  // Use useEffect to navigate instead of doing it during render
  useEffect(() => {
    if (!isConnected || !user) {
      navigate("/");
    }
  }, [isConnected, user, navigate]);
  
  useEffect(() => {
    if (isConnected && user) {
      fetchTokenBalance();
    }
  }, [isConnected, user]);
  
  
  // Return early if not connected or no user, but AFTER the useEffect is defined
  if (!isConnected || !user) {
    return null;
  }
  
  const levelProgress = calculateLevelProgress(user.xp);
  
  const handleAddTask = async () => {
    if (!newTask.title.trim()) {
      toast.error("Task title is required");
      return;
    }
    
    // Check if URL is provided for LeetCode tasks
    if (newTask.type === 'leetcode' && (!newTask.url || !newTask.url.trim())) {
      toast.error("URL is required for LeetCode problems", {
        description: "Please provide the full LeetCode problem URL (e.g., https://leetcode.com/problems/reverse-integer/)"
      });
      return;
    }
    
    // Validate LeetCode URL format
    if (newTask.type === 'leetcode' && newTask.url) {
      const leetcodeUrlPattern = /^https:\/\/leetcode\.com\/problems\/[a-z0-9\-]+\/?$/i;
      if (!leetcodeUrlPattern.test(newTask.url)) {
        toast.error("Invalid LeetCode problem URL", {
          description: "Please provide a valid LeetCode problem URL in the format: https://leetcode.com/problems/problem-name/"
        });
        return;
      }
    }
    
    setCreatingTask(true);
    setTaskCreationStatus('Checking for duplicate tasks...');
    
    try {
      // Use the new backend endpoint for task creation
      const response = await fetch('https://taskfi-backend-333055764507.asia-south2.run.app/api/create-task', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: newTask.title.trim(),
          description: newTask.description.trim(),
          type: newTask.type,
          url: newTask.url ? newTask.url.trim() : null,
          userAddress: address,
          reward: 0, // Let backend calculate
          xpReward: 0 // Let backend calculate
        })
      });
      
      const result = await response.json();
      
      if (!response.ok) {
        if (result.isDuplicate) {
          // Show error dialog for duplicate URL
          setErrorInfo({
            title: 'Duplicate Content Detected',
            description: result.message || 'You have already completed a task with this URL. Please choose a different URL.',
            errorType: 'duplicate'
          });
          setErrorDialogOpen(true);
        } else if (result.validationFailed) {
          // Show error dialog for non-educational content
          setErrorInfo({
            title: 'Invalid Content Type',
            description: result.message || `This ${newTask.type} does not appear to be educational or productivity-related. Please choose content that helps you learn or improve skills.`,
            errorType: 'validation'
          });
          setErrorDialogOpen(true);
        } else {
          // General error
          setErrorInfo({
            title: 'Task Creation Failed',
            description: result.message || 'Failed to create task. Please try again.',
            errorType: 'general'
          });
          setErrorDialogOpen(true);
        }
        return;
      }
      
      if (result.success) {
        setTaskCreationStatus('Task validated! Adding to your list...');
        
        // Calculate rewards for display (since backend handles storage)
        const complexity = estimateTaskComplexity(newTask.title, newTask.description);
        const rewards = calculateTaskReward(newTask.type, complexity);
        
        const taskToAdd = {
          ...newTask,
          reward: rewards.tokens,
          xpReward: rewards.xp
        };
        
        // Add to local state (mock tasks for UI)
        addTask(taskToAdd);
        
        // Reset form
        setNewTask({
          title: "",
          description: "",
          type: "leetcode",
          url: ""
        });
        setAddTaskDialogOpen(false);
        
        toast.success(`Task created! You'll earn ${rewards.tokens} tokens and ${rewards.xp} XP when completed.`, {
          description: "Complete the task to claim your rewards."
        });
      }
    } catch (error) {
      console.error('Error creating task:', error);
      toast.error('Failed to create task. Please try again.');
    } finally {
      setCreatingTask(false);
      setTaskCreationStatus('');
    }
  };
  
  const handleShareAchievement = (platform: string) => {
    const sharingBonus = 5;
    
    const shareMessage = `I just earned ${achievementToShare.reward} $LOKA tokens and ${achievementToShare.xpReward} XP on LokaChaKra by completing "${achievementToShare.title}"! #LokaChaKra #LearnAndEarn`;
    
    let shareUrl = "";
    
    switch(platform) {
      case "twitter":
        shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareMessage)}&url=${encodeURIComponent(window.location.origin)}`;
        break;
      case "linkedin":
        shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.origin)}&summary=${encodeURIComponent(shareMessage)}`;
        break;
      case "instagram":
        toast.info("Copy your achievement and share it on Instagram!");
        navigator.clipboard.writeText(shareMessage);
        break;
      default:
        if (navigator.share) {
          navigator.share({
            title: "LokaChaKra Achievement",
            text: shareMessage,
            url: window.location.origin
          }).catch(err => console.error("Error sharing:", err));
        }
    }
    
    if (shareUrl) {
      window.open(shareUrl, "_blank");
    }
    
            toast.success(`Shared! You earned ${sharingBonus} bonus $LOKA tokens!`);
    
    setShareDialogOpen(false);
  };
  
  const handleVerifyLeetcode = async () => {
    if (!verificationUsername.trim()) {
      toast.error("LeetCode username is required");
      return;
    }
    
    try {
      setVerifyingLeetcode(true);
      toast.info("Verifying LeetCode account...");
      
      // Get the wallet address from PrivyWeb3Context
      const walletAddress = address;
      
      if (!walletAddress) {
        toast.error("Wallet not connected");
        return;
      }
      
      console.log(`Attempting to verify LeetCode username: ${verificationUsername}`);
      console.log(`Using verification token: ${user.verificationToken}`);
      
      if (!user.verificationToken) {
        toast.error("Verification token not found. Please refresh the page or contact support.");
        return;
      }
      
      // Use backend API endpoint with proper headers
      const response = await fetch('https://taskfi-backend-333055764507.asia-south2.run.app/api/verify-leetcode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: verificationUsername,
          walletAddress: walletAddress,
          verificationToken: user.verificationToken
        })
      });
      
      const data = await response.json();
      
      if (response.ok && data.success) {
        toast.success("LeetCode account verified successfully!");
        await refreshUser(); // Refresh user data to get updated verification status
        setVerifyLeetcodeDialogOpen(false);
      } else {
        // Use error dialog instead of toast for verification errors
        if (data.message?.includes('already verified by another wallet')) {
          // Username already verified by another wallet
          setErrorInfo({
            title: 'Account Already Verified',
            description: 'This LeetCode username is already verified with another wallet. Each LeetCode account can only be linked to one wallet address.',
            errorType: 'account'
          });
          setErrorDialogOpen(true);
        } else if (data.message?.includes('Verification failed')) {
          // Token not found in LeetCode bio
          setErrorInfo({
            title: 'Verification Failed',
            description: 'We couldn\'t find your verification token in your LeetCode profile. Make sure you\'ve added the token to your LeetCode profile About Me section.',
            errorType: 'general'
          });
          setErrorDialogOpen(true);
        } else if (data.message?.includes('not found')) {
          // LeetCode user not found
          setErrorInfo({
            title: 'User Not Found',
            description: 'We couldn\'t find a LeetCode user with this username. Please check that you\'ve entered your username correctly.',
            errorType: 'general'
          });
          setErrorDialogOpen(true);
        } else {
          // General error as toast
          toast.error(data.message || "Verification failed. Please check your username and try again.");
        }
        console.error("Verification failed:", data);
      }
    } catch (error) {
      console.error("Verification error:", error);
      toast.error(error.message || "An error occurred during verification");
    } finally {
      setVerifyingLeetcode(false);
    }
  };
  
  const handleTaskCompletion = async (taskId: string) => {
    const taskToComplete = tasks.find(task => task.id === taskId);
    
    if (!taskToComplete) return;
    
    // If it's a video or course task, show the quiz
    if (taskToComplete.type === "video" || taskToComplete.type === "course") {
      setCurrentQuizTask(taskToComplete);
      setQuizDialogOpen(true);
      return;
    }
    
    // Complete the task - but don't show sharing dialog yet
    await completeTask(taskId);
  };
  
  const handleVerifyTask = async (taskId: string) => {
    try {
      // Get the task before verification attempt
      const taskToVerify = tasks.find(task => task.id === taskId);
      
      if (!taskToVerify) {
        toast.error("Task not found");
        return;
      }
      
      // Check if already verified (status is 'verified', not 'completed')
      if (taskToVerify.status === 'verified') {
        toast.info("Task already verified", {
          description: "This task has already been verified and rewards claimed."
        });
        return;
      }
      
      // For LeetCode tasks, we need to verify with the LeetCode username
      if (taskToVerify.type === 'leetcode') {
        // Check if user has verified their LeetCode account
        if (!user.leetcodeVerified || !user.leetcodeUsername) {
          toast.error("LeetCode account not verified", {
            description: "Please verify your LeetCode account first by clicking 'Verify LeetCode' button."
          });
          return;
        }
        
        // Extract the problem slug for clearer messaging
        const problemUrl = taskToVerify.url || '';
        const problemSlug = problemUrl.includes('/problems/') 
          ? problemUrl.split('/problems/')[1].split('/')[0] 
          : '';
        
        // Show instructional toast
        toast.info("Checking for LeetCode solution...", {
          description: `Make sure you've solved the exact problem: ${problemSlug.replace(/-/g, ' ')} in the last 25 minutes.`,
          duration: 5000
        });
        
        // Show loading toast
        toast.loading("Verifying LeetCode solution...");
        
        // Call the specific LeetCode verification endpoint
        const response = await fetch(`https://taskfi-backend-333055764507.asia-south2.run.app/api/verify/leetcode-task`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            leetcodeUsername: user.leetcodeUsername,
            problemUrl: taskToVerify.url,
            walletAddress: address,
            taskCreatedAt: taskToVerify.dateCreated
          }),
        });
        
        const result = await response.json();
        
        // Dismiss loading toast
        toast.dismiss();
        
        if (!result.success) {
          toast.error(result.message || "Verification failed");
          return;
        }
        
        // Instead of updating tasks directly, use completeTask
        // which will handle all the state updates properly
        await completeTask(taskId);
        
        // Refresh token balance and user data
        fetchTokenBalance();
        refreshUser();
        
        // Show achievement to share
        setAchievementToShare({
          title: taskToVerify.title,
          reward: result.reward || taskToVerify.reward,
          xpReward: result.xpReward || taskToVerify.xpReward,
          transactionHash: result.txHash
        });
        setShareDialogOpen(true);
        
        return;
      }
      
      // For other task types, use the general verification
      await verifyTaskCompletion(taskId);
      
      const verifiedTask = tasks.find(task => task.id === taskId);
      if (verifiedTask) {
        const txLink = getTaskTransactionLink(taskId);
        const txHash = txLink ? txLink.split('/').pop() : undefined;
        
        setAchievementToShare({
          title: verifiedTask.title,
          reward: verifiedTask.reward,
          xpReward: verifiedTask.xpReward,
          transactionHash: txHash
        });
        setShareDialogOpen(true);
      }
    } catch (error) {
      console.error("Verification error:", error);
      toast.error("Verification failed", {
        description: error.message || "An error occurred during verification."
      });
    }
  };
  
  const handleQuizSuccess = async () => {
    if (!currentQuizTask) return;
    
    try {
      // No need to complete the task again as it's already completed by the quiz verification process
      // await completeTask(currentQuizTask.id);
      
      // Close the quiz dialog first
      setQuizDialogOpen(false);
      
      // Set current quiz task to null to prevent reopening
      setCurrentQuizTask(null);
      
      // Show achievement popup after successful completion
      setAchievementToShare({
        title: currentQuizTask.title,
        reward: currentQuizTask.reward,
        xpReward: currentQuizTask.xpReward
      });
      setShareDialogOpen(true);
    } catch (error) {
      console.error("Task completion error:", error);
      toast.error("Failed to process completion", {
        description: error.message || "An error occurred during task completion."
      });
    }
  };
  
  const handleQuizFailure = () => {
    if (!currentQuizTask) return;
    
    // Close the quiz dialog
    setQuizDialogOpen(false);
    
    // Set current quiz task to null to prevent reopening
    setCurrentQuizTask(null);
    
    toast.error("Quiz failed", {
      description: "You need to pass the quiz to earn rewards for this task."
    });
  };
  
  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
            <p className="text-gray-400">Track your progress and complete tasks</p>
          </div>
          
          <div className="flex gap-3">
            {!user.leetcodeVerified ? (
              <Button 
                variant="outline" 
                className="gap-2 border-yellow-500/30 text-yellow-500 hover:bg-yellow-500/10"
                onClick={() => setVerifyLeetcodeDialogOpen(true)}
              >
                <Award className="h-4 w-4" />
                Verify LeetCode
              </Button>
            ) : (
              <Button 
                variant="outline" 
                className="gap-2 border-green-500/30 text-green-500 hover:bg-green-500/10 cursor-default"
              >
                <Check className="h-4 w-4" />
                LeetCode Verified: {user.leetcodeUsername}
              </Button>
            )}
            <Button
              onClick={() => {
                refreshUser();
                fetchTokenBalance();
                toast.success("User data refreshed!");
              }}
              variant="outline"
              className="gap-2"
            >
              Refresh Data
            </Button>
            <Button 
              className="gap-2 purple-gradient"
              onClick={() => setAddTaskDialogOpen(true)} 
            >
              <PlusCircle className="h-4 w-4" />
              Add Task
            </Button>
          </div>
        </div>
        
        <div className="mb-4 glass-card rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-10 w-10 rounded-full bg-yellow-500/10 flex items-center justify-center">
              <Coins className="h-5 w-5 text-yellow-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">Your $LOKA Balance</p>
              <div className="flex items-center gap-2">
                <p className="text-xl font-bold text-yellow-400">{tokenBalance}</p>
                <button
                  onClick={() => setBuyTokensDialogOpen(true)}
                  className="flex items-center justify-center h-6 w-6 rounded-full bg-yellow-500/10 text-yellow-400 hover:bg-yellow-500/20 transition-colors"
                  title="Buy TASK tokens"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>
          <Link 
            to="/leaderboard" 
            className="text-sm text-brand-purple flex items-center gap-1 hover:underline"
          >
            View Leaderboard
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
        
        <div className="mb-8 glass-card rounded-lg p-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 mb-3">
            <div>
              <p className="text-sm text-gray-400">Current Level</p>
              <h3 className="text-2xl font-bold flex items-center gap-2">
                Level {user.level}
                <span className="text-sm text-gray-400 font-normal">({user.xp} XP)</span>
              </h3>
            </div>
            <div className="text-right">
              <p className="text-sm text-brand-purple">
                {Math.floor(levelProgress)}% to Level {user.level + 1}
              </p>
            </div>
          </div>
          <Progress value={levelProgress} className="h-2 bg-gray-700">
            <div className="h-full bg-gradient-to-r from-brand-purple to-brand-purple-light rounded-full" />
          </Progress>
        </div>
        
        <div className="mb-8">
          <RewardStats user={user} />
        </div>
        
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Your Tasks</h2>
            {tasks.length > 0 && (
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-brand-purple hover:text-brand-purple-light"
                onClick={() => setAddTaskDialogOpen(true)}
              >
                <PlusCircle className="h-4 w-4 mr-1" />
                Add New
              </Button>
            )}
          </div>
          
          {tasks.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {tasks.map((task) => {
                // Calculate time remaining for LeetCode tasks
                const isLeetCodeTask = task.type === 'leetcode';
                const taskCreatedTime = new Date(task.dateCreated).getTime();
                const currentTime = Date.now();
                const minutesSinceCreation = (currentTime - taskCreatedTime) / (1000 * 60);
                const minutesRemaining = Math.max(0, 25 - Math.floor(minutesSinceCreation));
                const isTimedOut = minutesRemaining <= 0 && isLeetCodeTask;
                
                return (
                  <div 
                    key={task.id} 
                    className={`glass-card rounded-lg p-5 flex flex-col border ${
                      task.status === 'verified' ? 'border-brand-purple/30' : 
                      task.status === 'completed' ? 'border-green-500/30' : 
                      isTimedOut ? 'border-red-500/30' : 'border-transparent'
                    }`}
                  >
                    <div className="flex items-start gap-3 mb-3">
                      <TaskTypeIcon type={task.type} />
                      <div className="flex-grow">
                        <h3 className="font-semibold text-md mb-1">{task.title}</h3>
                        <p className="text-sm text-gray-400 line-clamp-2">{task.description}</p>
                      </div>
                      {task.status === 'verified' && (
                        <Badge variant="outline" className="bg-purple-500/20 text-purple-500 border-purple-500/30">
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          Verified
                        </Badge>
                      )}
                      {task.status === 'completed' && (
                        <Badge variant="outline" className="bg-yellow-500/20 text-yellow-500 border-yellow-500/30">
                          <Check className="h-3 w-3 mr-1" />
                          Completed
                        </Badge>
                      )}
                      {task.status === 'pending' && isTimedOut && (
                        <Badge variant="outline" className="bg-red-500/20 text-red-500 border-red-500/30">
                          <X className="h-3 w-3 mr-1" />
                          Expired
                        </Badge>
                      )}
                    </div>
                    
                    {task.url && (
                      <div className="mb-3 text-sm flex items-center">
                        <a 
                          href={task.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-brand-purple hover:underline flex items-center"
                        >
                          <ExternalLink className="h-3 w-3 mr-1" />
                          {task.type === 'leetcode' ? 'LeetCode Problem' : 
                           task.type === 'course' ? 'Course Link' : 'Video Link'}
                        </a>
                      </div>
                    )}
                    
                    {/* Transaction Explorer Link for verified tasks */}
                    {task.status === 'verified' && task.transactionInfo && (
                      <div className="mb-3 text-sm flex items-center">
                        <a
                          href={`https://explorer.solana.com/tx/${task.transactionInfo.txHash}?cluster=devnet`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-brand-purple hover:underline flex items-center"
                        >
                          <ExternalLink className="h-3 w-3 mr-1" />
                          Transaction Explorer
                        </a>
                      </div>
                    )}
                    
                    <div className="flex items-center justify-between text-sm text-gray-400 mb-3">
                      <span>Reward: <span className="text-yellow-400">{task.reward} $LOKA</span></span>
                      <span>XP: <span className="text-brand-purple">{task.xpReward} XP</span></span>
                    </div>
                    
                    {/* LeetCode time remaining indicator */}
                    {isLeetCodeTask && task.status === 'pending' && minutesRemaining > 0 && (
                      <div className="mb-3">
                        <p className="text-xs text-gray-400 mb-1">Time remaining for verification:</p>
                        <div className="w-full bg-gray-700 h-2 rounded-full">
                          <div 
                            className="bg-amber-500 h-full rounded-full"
                            style={{ width: `${(minutesRemaining / 25) * 100}%` }}
                          ></div>
                        </div>
                        <p className="text-xs text-amber-500 mt-1">{minutesRemaining} minutes</p>
                      </div>
                    )}
                    
                    <div className="mt-auto pt-3 flex justify-between">
                      {task.status === 'pending' && (
                        <>
                          {isLeetCodeTask && minutesRemaining > 0 ? (
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-brand-purple/30 text-brand-purple hover:bg-brand-purple/10"
                              onClick={() => handleVerifyTask(task.id)}
                            >
                              <CheckCircle2 className="h-4 w-4 mr-1" />
                              Verify Solution
                            </Button>
                          ) : isLeetCodeTask && minutesRemaining <= 0 ? (
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-red-500/30 text-red-500 cursor-not-allowed opacity-70"
                              disabled
                            >
                              <X className="h-4 w-4 mr-1" />
                              Time Expired
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-brand-purple/30 text-brand-purple hover:bg-brand-purple/10"
                              onClick={() => handleTaskCompletion(task.id)}
                            >
                              <Check className="h-4 w-4 mr-1" />
                              Mark Complete
                            </Button>
                          )}
                          
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-500 hover:text-red-400 hover:bg-red-400/10"
                            onClick={() => deleteTask(task.id)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                      
                      {task.status === 'completed' && !task.transactionInfo && (
                        <>
                          <div className="flex items-center">
                            <span className="text-green-500 flex items-center text-sm">
                              <CheckCircle2 className="h-4 w-4 mr-1" />
                              Verified Task
                            </span>
                          </div>
                          
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-500 hover:text-red-400 hover:bg-red-400/10"
                            onClick={() => deleteTask(task.id)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                      
                      {task.status === 'completed' && task.transactionInfo && (
                        <a
                          href={`https://explorer.solana.com/tx/${task.transactionInfo.txHash}?cluster=devnet`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-brand-purple hover:underline flex items-center"
                        >
                          <ExternalLink className="h-3 w-3 mr-1" />
                          View Transaction
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="glass-card rounded-lg p-10 text-center">
              <div className="flex flex-col items-center gap-3">
                <div className="w-16 h-16 rounded-full bg-brand-purple-light/10 flex items-center justify-center">
                  <PlusCircle className="h-7 w-7 text-brand-purple-light" />
                </div>
                <h3 className="text-xl font-semibold">No tasks yet</h3>
                <p className="text-gray-400 max-w-md mx-auto">
                  Create your first task to start earning rewards. You can add LeetCode problems, educational videos, or courses.
                </p>
                <Button 
                  className="mt-2 purple-gradient"
                  onClick={() => setAddTaskDialogOpen(true)}
                >
                  <PlusCircle className="h-4 w-4 mr-2" />
                  Add Your First Task
                </Button>
              </div>
            </div>
          )}
        </div>
        <Dialog open={verifyLeetcodeDialogOpen} onOpenChange={setVerifyLeetcodeDialogOpen}>
  <DialogContent className="glass-card border-brand-purple/20">
    <DialogHeader>
      <DialogTitle>Verify Your LeetCode Account</DialogTitle>
      <DialogDescription>
        Add this verification token to your LeetCode bio to prove ownership.
      </DialogDescription>
    </DialogHeader>
    
    <div className="space-y-4 py-4">
      <div className="glass-card bg-brand-dark-lighter/30 rounded-md p-4">
        <p className="text-sm text-gray-400 mb-2">Your verification token:</p>
        <div className="font-mono text-brand-purple font-semibold p-2 bg-brand-dark-lighter/50 rounded border border-brand-purple/20">
          {user.verificationToken ? (
            user.verificationToken
          ) : (
            <>
              <span className="text-amber-500">Loading token...</span>
              <Button 
                variant="ghost" 
                size="sm" 
                className="ml-2 text-xs" 
                onClick={() => {
                  refreshUser();
                  toast.info("Generating verification token...");
                }}
              >
                Generate
              </Button>
            </>
          )}
        </div>
      </div>
      
      <ol className="space-y-3 text-sm text-gray-300">
        <li className="flex gap-2">
          <span className="text-brand-purple font-semibold">1.</span>
          <span>Go to your LeetCode profile page</span>
        </li>
        <li className="flex gap-2">
          <span className="text-brand-purple font-semibold">2.</span>
          <span>Edit your profile</span>
        </li>
        <li className="flex gap-2">
          <span className="text-brand-purple font-semibold">3.</span>
          <span>Add this verification token to your bio</span>
        </li>
        <li className="flex gap-2">
          <span className="text-brand-purple font-semibold">4.</span>
          <span>Save your profile</span>
        </li>
      </ol>
      
      <div className="space-y-2">
        <label className="text-sm text-gray-300">
          Your LeetCode Username
        </label>
        <Input 
          placeholder="leetcode_username" 
          value={verificationUsername}
          onChange={(e) => setVerificationUsername(e.target.value)}
        />
      </div>
    </div>
    
    <div className="flex justify-end gap-3">
      <Button
        variant="ghost"
        onClick={() => setVerifyLeetcodeDialogOpen(false)}
      >
        Cancel
      </Button>
      <Button
        className="purple-gradient"
        onClick={handleVerifyLeetcode}
        disabled={verifyingLeetcode}
      >
        {verifyingLeetcode ? "Verifying..." : "Verify Account"}
      </Button>
    </div>
  </DialogContent>
</Dialog>

<Dialog open={addTaskDialogOpen} onOpenChange={setAddTaskDialogOpen}>
  <DialogContent className="glass-card border-brand-purple/20">
    <DialogHeader>
      <DialogTitle>Add New Task</DialogTitle>
      <DialogDescription>
        Create a new task to complete and earn rewards.
      </DialogDescription>
    </DialogHeader>
    
    <div className="space-y-4 py-4">
      <div className="space-y-2">
        <label className="text-sm text-gray-300">
          Task Title
        </label>
        <Input 
          placeholder={getTitlePlaceholder(newTask.type)} 
          value={newTask.title}
          onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
        />
      </div>
      
      <div className="space-y-2">
        <label className="text-sm text-gray-300">
          Description
        </label>
        <Textarea 
          placeholder={getDescriptionPlaceholder(newTask.type)} 
          value={newTask.description}
          onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
        />
      </div>
      
      <div className="space-y-2">
        <label className="text-sm text-gray-300">
          Task Type
        </label>
        <Select 
          value={newTask.type} 
          onValueChange={(value: string) => setNewTask({ 
            ...newTask, 
            type: value as "leetcode" | "course" | "video" 
          })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="glass-card">
            <SelectItem value="leetcode">LeetCode Problem</SelectItem>
            <SelectItem value="course">Course</SelectItem>
            <SelectItem value="video">Video</SelectItem>
          </SelectContent>
        </Select>
      </div>
      
      <div className="space-y-2">
        <label className="text-sm text-gray-300">
          URL 
        </label>
        <Input 
          placeholder={getUrlPlaceholder(newTask.type)} 
          value={newTask.url}
          onChange={(e) => setNewTask({ ...newTask, url: e.target.value })}
        />
        <p className="text-xs text-gray-500">
          System will automatically calculate token and XP rewards based on task complexity
        </p>
      </div>
    </div>
    
    <div className="flex justify-end gap-3">
      <Button
        variant="ghost"
        onClick={() => setAddTaskDialogOpen(false)}
        disabled={creatingTask}
      >
        Cancel
      </Button>
      <Button
        className="purple-gradient"
        onClick={handleAddTask}
        disabled={creatingTask}
      >
        {creatingTask ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            {taskCreationStatus || 'Creating Task...'}
          </>
        ) : (
          'Add Task'
        )}
      </Button>
    </div>
  </DialogContent>
</Dialog>

<Dialog open={shareDialogOpen} onOpenChange={setShareDialogOpen}>
  <DialogContent className="glass-card border-brand-purple/20">
    <DialogHeader>
      <DialogTitle>Achievement Unlocked! 🎉</DialogTitle>
      <DialogDescription>
                        Share your achievement to earn 5 bonus $LOKA tokens!
      </DialogDescription>
    </DialogHeader>
    
    <div className="py-4">
      <div className="glass-card bg-gradient-to-r from-brand-purple/20 to-brand-purple-dark/20 rounded-lg p-6 mb-4">
        <div className="flex justify-center mb-3">
          <div className="w-16 h-16 rounded-full bg-brand-purple/20 flex items-center justify-center">
            <Award className="h-8 w-8 text-brand-purple" />
          </div>
        </div>
        
        <h3 className="text-center font-semibold text-xl mb-1">
          {achievementToShare.title}
        </h3>
        
        {/* Display transaction link if available */}
        {achievementToShare.transactionHash && (
          <a 
            href={`https://explorer.solana.com/tx/${achievementToShare.transactionHash}?cluster=devnet`} 
            target="_blank" 
            rel="noopener noreferrer"
            className="mt-2 flex items-center justify-center gap-1 text-xs text-green-500 hover:underline"
          >
            <ExternalLink className="h-3 w-3" />
            View Transaction on Solana Explorer
          </a>
        )}
        
        <div className="flex justify-center gap-6 mt-4">
          <div className="text-center">
            <p className="text-sm text-gray-400">Tokens</p>
            <p className="text-xl font-bold text-yellow-400">{achievementToShare.reward}</p>
          </div>
          <div className="text-center">
            <p className="text-sm text-gray-400">XP</p>
            <p className="text-xl font-bold text-brand-purple">{achievementToShare.xpReward}</p>
          </div>
        </div>
      </div>
      
      <p className="text-center text-gray-300 mb-4">Share on:</p>
      
      <div className="flex justify-center gap-4">
        <Button 
          variant="outline" 
          size="icon" 
          className="w-10 h-10 rounded-full bg-blue-500/10 border-blue-500/20 hover:bg-blue-500/20 text-blue-400"
          onClick={() => handleShareAchievement("twitter")}
        >
          <Twitter className="h-5 w-5" />
        </Button>
        <Button 
          variant="outline"
          size="icon"
          className="w-10 h-10 rounded-full bg-blue-700/10 border-blue-700/20 hover:bg-blue-700/20 text-blue-600"
          onClick={() => handleShareAchievement("linkedin")}
        >
          <Linkedin className="h-5 w-5" />
        </Button>
        <Button 
          variant="outline"
          size="icon"
          className="w-10 h-10 rounded-full bg-pink-600/10 border-pink-600/20 hover:bg-pink-600/20 text-pink-500"
          onClick={() => handleShareAchievement("instagram")}
        >
          <Instagram className="h-5 w-5" />
        </Button>
        <Button 
          variant="outline"
          size="icon"
          className="w-10 h-10 rounded-full bg-gray-500/10 border-gray-500/20 hover:bg-gray-500/20 text-gray-400"
          onClick={() => handleShareAchievement("other")}
        >
          <Share2 className="h-5 w-5" />
        </Button>
      </div>
    </div>
    
    <div className="flex justify-end">
      <Button
        variant="ghost"
        onClick={() => setShareDialogOpen(false)}
      >
        Maybe Later
      </Button>
    </div>
  </DialogContent>
</Dialog>
        
        {currentQuizTask && (
        <TaskQuiz
          task={currentQuizTask}
          open={quizDialogOpen}
          onOpenChange={setQuizDialogOpen}
          onSuccess={handleQuizSuccess}
          onFailure={handleQuizFailure}
        />
      )}
      
      {/* Add the error dialog */}
      <ErrorDialog
        open={errorDialogOpen}
        onOpenChange={setErrorDialogOpen}
        title={errorInfo.title}
        description={errorInfo.description}
        errorType={errorInfo.errorType}
      />
      
      {/* Buy Tokens Dialog */}
      <BuyTokensDialog
        open={buyTokensDialogOpen}
        onOpenChange={setBuyTokensDialogOpen}
      />
      </div>
    </MainLayout>
  );
};

export default Dashboard;
