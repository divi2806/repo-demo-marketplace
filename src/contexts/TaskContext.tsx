import { createContext, useState, useContext, useEffect, ReactNode } from 'react';
import { toast } from 'sonner';
import { useWeb3 } from './PrivyWeb3Context';
import { mockTasks } from '../lib/mockData';
import { Task } from '../types';
import { saveUserActivity, saveUserTransaction } from '@/services/firebase';
import { User } from '@/types';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { 
  Twitter, 
  Linkedin, 
  Instagram, 
  CheckCircle2, 
  Coins,
  Loader2,
  Zap,
  AlertCircle
} from "lucide-react";
import { getUserXpMultiplier } from '@/services/storeService';

// Backend configuration
const BACKEND_URL = 'https://taskfi-backend-333055764507.asia-south2.run.app';

// Add transaction info to the Task type, updated for Solana
interface TransactionInfo {
  txHash: string;
  network: string;
}

// Extend Task to include transaction info
interface ExtendedTask extends Task {
  transactionInfo?: TransactionInfo;
}

// Quiz types
interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correct_answer: string;
  difficulty?: string;
}

interface QuizAnswer {
  questionId: string;
  selectedAnswer: string;
  is_correct: boolean;
  difficulty?: string;
}

// Add a new interface for leetcode verification error
interface LeetCodeVerificationError {
  message: string;
  recentSubmissions?: Array<{
    title: string;
    titleSlug: string;
    timestamp: number;
  }>;
}

interface TaskContextType {
  tasks: ExtendedTask[];
  loading: boolean;
  addTask: (task: Partial<Task>) => void;
  completeTask: (taskId: string) => Promise<void>;
  verifyTaskCompletion: (taskId: string) => Promise<void>;
  verifyQuizCompletion: (taskId: string, quizAnswers: QuizAnswer[]) => Promise<boolean>;
  deleteTask: (taskId: string) => void;
  getTaskTransactionLink: (taskId: string) => string | null;
  generateTaskQuiz: (task: Task) => Promise<QuizQuestion[]>;
  verifyLeetCodeTask: (taskId: string, leetcodeUsername: string) => Promise<void>;
}

const TaskContext = createContext<TaskContextType>({
  tasks: [],
  loading: false,
  addTask: () => {},
  completeTask: async () => {},
  verifyTaskCompletion: async () => {},
  verifyQuizCompletion: async () => false,
  deleteTask: () => {},
  getTaskTransactionLink: () => null,
  generateTaskQuiz: async () => [],
  verifyLeetCodeTask: async () => {},
});

export const useTasks = () => useContext(TaskContext);

export const TaskProvider = ({ children }: { children: ReactNode }) => {
  const [tasks, setTasks] = useState<ExtendedTask[]>([]);
  const [loading, setLoading] = useState(false);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [completedTaskId, setCompletedTaskId] = useState<string | null>(null);
  const { user, address, refreshUser, fetchTokenBalance, addUserXP } = useWeb3();
  
  // Add state for the LeetCode verification error dialog
  const [leetCodeErrorDialogOpen, setLeetCodeErrorDialogOpen] = useState(false);
  const [leetCodeError, setLeetCodeError] = useState<LeetCodeVerificationError | null>(null);

  // Load tasks when user changes
  useEffect(() => {
    if (user) {
      // Filter tasks for the current user
      setTasks(mockTasks.filter(task => task.userId === user.id) as ExtendedTask[]);
    } else {
      setTasks([]);
    }
  }, [user]);

  const addTask = (taskData: Partial<Task>) => {
    if (!user) {
      toast.error('You need to connect your wallet first');
      return;
    }

    // Generate random rewards based on task type
    const randomReward = Math.floor(Math.random() * 20) + 5;  // 5-25 tokens
    const randomXP = Math.floor(Math.random() * 150) + 50;   // 50-200 XP

    const newTask: ExtendedTask = {
      id: Math.random().toString(36).substring(2, 10),
      userId: user.id,
      title: taskData.title || '',
      description: taskData.description || '',
      type: taskData.type || 'leetcode',
      status: 'pending',
      reward: taskData.reward || randomReward,
      xpReward: taskData.xpReward || randomXP,
      url: taskData.url,
      dateCreated: new Date().toISOString(),
    };

    mockTasks.push(newTask);
    setTasks([...tasks, newTask]);
    toast.success('Task added successfully');
  };

  const completeTask = async (taskId: string) => {
    try {
      setLoading(true);
      const taskIndex = tasks.findIndex(t => t.id === taskId);
      
      if (taskIndex === -1) {
        toast.error('Task not found');
        return;
      }

      const updatedTask: ExtendedTask = {
        ...tasks[taskIndex],
        status: 'completed',
        dateCompleted: new Date().toISOString(),
      };

      mockTasks[mockTasks.findIndex(t => t.id === taskId)] = updatedTask;
      
      const updatedTasks = [...tasks];
      updatedTasks[taskIndex] = updatedTask;
      setTasks(updatedTasks);
      
      // Open sharing dialog
      setCompletedTaskId(taskId);
      setShareDialogOpen(true);
    } catch (error) {
      console.error('Error completing task:', error);
      toast.error('Failed to complete task');
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async (platform: 'twitter' | 'linkedin' | 'instagram') => {
    if (!completedTaskId || !address) return;
    
    const task = tasks.find(t => t.id === completedTaskId);
    if (!task) return;
    
    toast.success(`Shared your achievement to ${platform}!`);
    
    // Give bonus tokens for sharing via backend API
    const bonusTokens = 5;
    
    try {
      const response = await fetch(`${BACKEND_URL}/api/task/share-bonus`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userAddress: address,
          amount: bonusTokens,
          taskId: completedTaskId,
          platform
        }),
      });

      if (response.ok) {
        const result = await response.json();
      
          toast.success(`Earned ${bonusTokens} bonus $LOKA tokens for sharing!`, {
      icon: <Coins className="h-4 w-4 text-yellow-500" />
    });
    
    // Save sharing bonus transaction
        await saveUserTransaction({
      id: `tx-share-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
          userId: user?.id || '',
      type: 'earning',
      amount: bonusTokens,
      date: new Date().toISOString(),
      description: `Sharing bonus for '${task.title}'`,
          source: 'Social Sharing',
          txHash: result.signature
        });
        
      // Refresh token balance
      fetchTokenBalance();
      }
    } catch (error) {
      console.error('Error giving sharing bonus:', error);
    }
  };

  const getTaskTransactionLink = (taskId: string): string | null => {
    const task = tasks.find(t => t.id === taskId);
    if (!task?.transactionInfo?.txHash) return null;
    
      return `https://explorer.solana.com/tx/${task.transactionInfo.txHash}?cluster=devnet`;
  };

  // LeetCode task verification
  const verifyLeetCodeTask = async (taskId: string, leetcodeUsername: string) => {
    if (!address || !user) {
      toast.error('Please connect your wallet to verify task completion');
      return;
    }

    try {
      setLoading(true);
      
      const taskIndex = tasks.findIndex(t => t.id === taskId);
      if (taskIndex === -1) {
        toast.error('Task not found');
        return;
      }

      const task = tasks[taskIndex];
      if (task.status === 'completed') {
        toast.info('This task is already completed');
        return;
      }
      
      if (task.type !== 'leetcode' || !task.url) {
        toast.error('This is not a valid LeetCode task');
        return;
      }
      
      // Check if we are within 25 minutes of task creation
      const taskCreatedTime = new Date(task.dateCreated).getTime();
      const currentTime = Date.now();
      const minutesSinceCreation = (currentTime - taskCreatedTime) / (1000 * 60);
      
      if (minutesSinceCreation > 25) {
        toast.error('Task time limit exceeded', {
          description: 'This task was created more than 25 minutes ago. Please create a new task and solve the problem again.'
        });
        return;
      }
        
      // Call backend API for LeetCode verification
      const response = await fetch(`${BACKEND_URL}/api/verify/leetcode-task`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          leetcodeUsername,
          problemUrl: task.url,
          walletAddress: address,
          taskCreatedAt: task.dateCreated
        }),
      });

      const result = await response.json();
          
      if (result.success) {
        const txHash = result.txHash;
        const tokenReward = result.reward || task.reward || 10;
        const xpReward = result.xpReward || task.xpReward || 50;
            
        // Save transaction
        await saveUserTransaction({
          id: `task-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
          userId: user.id,
          type: 'earning',
          amount: tokenReward,
          date: new Date().toISOString(),
          description: `LeetCode task reward: ${task.title}`,
          source: 'LeetCode Verification',
          txHash
        });
            
        // Update token balance
        fetchTokenBalance();
            
        // Add XP reward
        await addUserXP(xpReward);
            
        // Save user activity
        await saveUserActivity({
          id: `activity-task-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
          userId: user.id,
          type: 'leetcode',
          title: 'Completed LeetCode task',
          description: `Completed LeetCode task: ${result.problemTitle || task.title}`,
          date: new Date().toISOString(),
          tokensEarned: tokenReward,
          xpEarned: xpReward,
          details: {
            problemDifficulty: result.problemDifficulty,
            problemTitle: result.problemTitle,
            xpMultiplier: result.xpMultiplier,
            boostApplied: result.boostApplied
          }
        });
            
        // Update task status and add transaction info
        const updatedTask: ExtendedTask = {
          ...task,
          status: 'verified',
          dateCompleted: new Date().toISOString(),
          transactionInfo: {
            txHash,
            network: 'devnet'
          }
        };
          
        const updatedTasks = [...tasks];
        updatedTasks[taskIndex] = updatedTask;
        setTasks(updatedTasks);
          
        // Update in mock data too for persistence in current session
        const mockTaskIndex = mockTasks.findIndex(t => t.id === taskId);
        if (mockTaskIndex !== -1) {
          mockTasks[mockTaskIndex] = updatedTask;
        }
            
        toast.success(`LeetCode verification successful! Earned ${tokenReward} tokens and ${xpReward} XP.`, {
          description: result.message || 'Your LeetCode submission was verified successfully.'
        });
      } else {
        // Enhanced error handling for different error types
        if (result.recentSubmissions) {
          // Set error data for the dialog
          setLeetCodeError({
            message: result.message || 'Could not verify your LeetCode submission.',
            recentSubmissions: result.recentSubmissions
          });
          // Open the error dialog
          setLeetCodeErrorDialogOpen(true);
        } else if (result.message?.includes('more than 25 minutes ago')) {
          toast.error('Solution is too old', {
            description: result.message
          });
        } else {
          toast.error('LeetCode verification failed', {
            description: result.message || 'Could not verify your LeetCode submission.'
          });
        }
      }
    } catch (error) {
      console.error('Error in verifyLeetCodeTask:', error);
      toast.error('Failed to verify LeetCode task', {
        description: error.message || 'An error occurred during verification.'
      });
    } finally {
      setLoading(false);
    }
  };

  // Function to apply XP booster multiplier
  const applyXpBooster = async (baseXp: number): Promise<number> => {
    if (!user?.id) return baseXp;
    
    try {
      // Get the user's current XP multiplier from active boosters
      const multiplier = await getUserXpMultiplier(user.id);
      
      // Apply the multiplier to the base XP
      const boostedXp = Math.floor(baseXp * multiplier);
      
      // If there was a boost, show a toast notification
      if (multiplier > 1) {
        toast.success(`XP Boost Applied: ${baseXp} → ${boostedXp} XP (${multiplier}x)`, {
          icon: <Zap className="h-4 w-4 text-yellow-400" />
        });
      }
      
      return boostedXp;
    } catch (error) {
      console.error('Error applying XP booster:', error);
      return baseXp; // Return the base XP if there's an error
    }
  };

  const verifyTaskCompletion = async (taskId: string) => {
    try {
      setLoading(true);
      const taskIndex = tasks.findIndex(t => t.id === taskId);
      
      if (taskIndex === -1) {
        toast.error('Task not found');
        return;
      }
      
      const task = tasks[taskIndex];
      
      if (task.status === 'verified') {
        toast.error('Task already verified');
        return;
      }
      
      // Check if the user is connected
      if (!user || !address) {
        toast.error('You need to connect your wallet first');
        return;
      }

      // Call backend API to verify task
      const response = await fetch(`${BACKEND_URL}/api/task/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userAddress: address,
          amount: task.reward,
          taskId: task.id,
          taskType: task.type
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to verify task');
      }

      const result = await response.json();
      
      if (result && result.signature) {
        // Apply XP booster to the task's XP reward
        const boostedXp = await applyXpBooster(task.xpReward);
        
        // Update the task with the transaction info and mark as verified
        const updatedTask: ExtendedTask = {
          ...task,
          status: 'verified',
          transactionInfo: {
            txHash: result.signature,
            network: 'solana'
          }
        };

        // Update the tasks array
        const updatedTasks = [...tasks];
        updatedTasks[taskIndex] = updatedTask;
        setTasks(updatedTasks);
        
        // Update the mock tasks array as well
        const mockTaskIndex = mockTasks.findIndex(t => t.id === taskId);
        if (mockTaskIndex !== -1) {
          mockTasks[mockTaskIndex] = updatedTask;
        }

        // Add XP to user
        await addUserXP(boostedXp);
        
        // Save user activity
        await saveUserActivity({
          id: `task-${Date.now()}`,
          userId: user.id,
          type: task.type,
          title: `Completed ${task.title}`,
          description: `You earned ${task.reward} $LOKA tokens and ${boostedXp} XP for completing this task.`,
          date: new Date().toISOString(),
          tokensEarned: task.reward,
          xpEarned: boostedXp,
          details: {
            taskId: task.id,
            taskType: task.type,
            reward: task.reward,
            xpReward: boostedXp
          }
        });
        
        // Save transaction record
        await saveUserTransaction({
          id: `tx-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
          userId: user.id,
          type: 'earning',
          amount: task.reward,
          date: new Date().toISOString(),
          description: `Reward for completing '${task.title}'`,
          source: task.type,
          txHash: result.signature
        });

        // Refresh user data and token balance
        await refreshUser();
        await fetchTokenBalance();
        
        toast.success(`Task verified! Earned ${task.reward} $LOKA tokens and ${boostedXp} XP`, {
          icon: <CheckCircle2 className="h-4 w-4 text-green-500" />
        });
      } else {
        throw new Error('No transaction signature received');
      }
    } catch (error: any) {
      console.error('Error verifying task:', error);
      toast.error(error.message || 'Failed to verify task');
    } finally {
      setLoading(false);
    }
  };

  // Generate quiz for video tasks
  const generateTaskQuiz = async (task: Task): Promise<QuizQuestion[]> => {
    try {
      console.log('Generating quiz for task:', task.title);
      
      const response = await fetch(`${BACKEND_URL}/api/generate-quiz`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          topic: task.title,
          task_title: task.title,
          task_description: task.description || '',
          num_questions: 5,
          videoUrl: task.url,
          userId: user?.id
        }),
      });

      console.log('Response status:', response.status);
      
      if (response.ok) {
        const result = await response.json();
        console.log('Quiz generation result:', result);
        
        if (result.success && result.questions && result.questions.length > 0) {
          // Convert backend format to frontend format
          return result.questions.map((q: any, index: number) => ({
            id: `q${index + 1}`,
            question: q.question,
            options: Array.isArray(q.options) ? q.options : 
                    (q.correct_answer && q.incorrect_answers ? 
                    [q.correct_answer, ...q.incorrect_answers].sort(() => Math.random() - 0.5) : 
                    ['No options available']),
            correct_answer: q.correct_answer || q.correctAnswer || 'No correct answer',
            difficulty: q.difficulty || 'medium'
          }));
        } else {
          console.warn('No questions returned from backend or invalid format:', result);
          return generateFallbackQuestions(5);
        }
      } else {
        // Handle duplicate video error specifically
        const errorResult = await response.json();
        if (errorResult.alreadyCompleted) {
          throw new Error(errorResult.message);
        }
        
        console.error('Failed to generate quiz, status:', response.status);
        return generateFallbackQuestions(5);
      }
      
    } catch (error) {
      console.error('Error generating quiz:', error);
      
      // If it's a duplicate video error, re-throw it to show to user
      if (error.message.includes('already completed a task with this video')) {
        throw error;
      }
      
      toast.error('Failed to generate quiz questions');
      return generateFallbackQuestions(5);
    }
  };

  // Generate some fallback questions if the backend fails
  const generateFallbackQuestions = (numQuestions: number): QuizQuestion[] => {
    console.log('Generating fallback questions');
    
    const questions = [
      {
        id: 'q1',
        question: 'What is the main focus of this task?',
        options: ['Learning new concepts', 'Applying knowledge', 'Testing skills', 'All of the above'],
        correct_answer: 'All of the above',
        difficulty: 'easy'
      },
      {
        id: 'q2',
        question: 'What is the best approach for completing this task?',
        options: ['Trial and error', 'Following a tutorial', 'Understanding the fundamentals first', 'Asking for help'],
        correct_answer: 'Understanding the fundamentals first',
        difficulty: 'medium'
      },
      {
        id: 'q3',
        question: 'Which skill is most important for this task?',
        options: ['Problem solving', 'Memorization', 'Speed', 'Creativity'],
        correct_answer: 'Problem solving',
        difficulty: 'medium'
      },
      {
        id: 'q4',
        question: 'How can you verify that your solution is correct?',
        options: ['Ask someone else', 'Compare with examples', 'Run tests', 'All of the above'],
        correct_answer: 'All of the above',
        difficulty: 'medium'
      },
      {
        id: 'q5',
        question: 'What should you do if you get stuck on this task?',
        options: ['Give up immediately', 'Search for similar examples', 'Break the problem into smaller parts', 'Skip to another task'],
        correct_answer: 'Break the problem into smaller parts',
        difficulty: 'hard'
      }
    ];
    
    return questions.slice(0, numQuestions);
  };

  // Verify quiz completion
  const verifyQuizCompletion = async (taskId: string, quizAnswers: QuizAnswer[]): Promise<boolean> => {
    try {
      setLoading(true);
      const taskIndex = tasks.findIndex(t => t.id === taskId);
      
      if (taskIndex === -1) {
        toast.error('Task not found');
        return false;
      }
      
      const task = tasks[taskIndex];
      
      if (task.status === 'verified') {
        toast.error('Task already verified');
        return false;
      }
      
      // Use a fallback userId if wallet isn't connected
      const userId = user?.id || task.userId;
      const userAddress = address || userId;
      
      // Calculate score
      const correctAnswers = quizAnswers.filter(answer => answer.is_correct).length;
      const totalQuestions = quizAnswers.length;
      const scorePercentage = Math.round((correctAnswers / totalQuestions) * 100);
      
      // Determine if the quiz is passed (70% or higher)
      const isPassed = scorePercentage >= 70;
      
      if (!isPassed) {
        toast.error(`Quiz failed. Score: ${scorePercentage}%. You need at least 70% to pass.`);
        return false;
      }
      
      // Calculate reward based on score
      const rewardMultiplier = scorePercentage / 100;
      const adjustedReward = Math.round(task.reward * rewardMultiplier);

      try {
        // Call backend API to verify task
        const response = await fetch(`${BACKEND_URL}/api/task/verify`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userAddress: userAddress,
            amount: adjustedReward,
            taskId: task.id,
            taskType: 'quiz',
            score: scorePercentage
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to verify quiz');
        }

        const result = await response.json();
        
        if (result && result.signature) {
          // Apply XP booster to the task's XP reward
          const baseXp = Math.round(task.xpReward * rewardMultiplier);
          const boostedXp = await applyXpBooster(baseXp);
          
          // Update the task with the transaction info and mark as verified
          const updatedTask: ExtendedTask = {
            ...task,
            status: 'verified',
            reward: adjustedReward, // Update with adjusted reward
            transactionInfo: {
              txHash: result.signature,
              network: 'solana'
            }
          };

          // Update the tasks array
          const updatedTasks = [...tasks];
          updatedTasks[taskIndex] = updatedTask;
          setTasks(updatedTasks);
          
          // Update the mock tasks array as well
          const mockTaskIndex = mockTasks.findIndex(t => t.id === taskId);
          if (mockTaskIndex !== -1) {
            mockTasks[mockTaskIndex] = updatedTask;
          }

          // Add XP to user if connected
          if (user) {
            await addUserXP(boostedXp);
          }
          
          // Try to save user activity, but don't fail if it doesn't work
          try {
            await saveUserActivity({
              id: `quiz-${Date.now()}`,
              userId: userId,
              type: 'quiz',
              title: `Completed Quiz: ${task.title}`,
              description: `You earned ${adjustedReward} $LOKA tokens and ${boostedXp} XP for completing this quiz with a score of ${scorePercentage}%.`,
              date: new Date().toISOString(),
              tokensEarned: adjustedReward,
              xpEarned: boostedXp,
              details: {
                taskId: task.id,
                score: scorePercentage,
                correctAnswers,
                totalQuestions,
                reward: adjustedReward,
                xpReward: boostedXp
              }
            });
          } catch (activityError) {
            console.warn("Could not save user activity, but continuing with quiz completion", activityError);
          }
          
          // Try to save transaction record, but don't fail if it doesn't work
          try {
            await saveUserTransaction({
              id: `tx-quiz-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
              userId: userId,
              type: 'earning',
              amount: adjustedReward,
              date: new Date().toISOString(),
              description: `Quiz reward for '${task.title}' (Score: ${scorePercentage}%)`,
              source: 'quiz',
              txHash: result.signature
            });
          } catch (transactionError) {
            console.warn("Could not save user transaction, but continuing with quiz completion", transactionError);
          }

          // Refresh user data and token balance if connected
          if (user && address) {
            await refreshUser();
            await fetchTokenBalance();
          }
          
          toast.success(`Quiz passed! Earned ${adjustedReward} $LOKA tokens and ${boostedXp} XP`, {
            icon: <CheckCircle2 className="h-4 w-4 text-green-500" />
          });
          
          return true;
        } else {
          throw new Error('No transaction signature received');
        }
      } catch (apiError) {
        console.error('Error with backend API:', apiError);
        
        // Even if the API call fails, we'll mark the quiz as completed locally
        toast.warning('Network issue detected, but your quiz has been completed locally');
        
        const updatedTask: ExtendedTask = {
          ...task,
          status: 'completed',
          reward: adjustedReward
        };

        // Update the tasks array
        const updatedTasks = [...tasks];
        updatedTasks[taskIndex] = updatedTask;
        setTasks(updatedTasks);
        
        return true;
      }
    } catch (error: any) {
      console.error('Error verifying quiz:', error);
      toast.error(error.message || 'Failed to verify quiz');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const deleteTask = (taskId: string) => {
    const updatedTasks = tasks.filter(task => task.id !== taskId);
    setTasks(updatedTasks);
    
    // Also update mock tasks
    const index = mockTasks.findIndex(task => task.id === taskId);
    if (index !== -1) {
      mockTasks.splice(index, 1);
    }
    
    toast.success('Task deleted');
  };

  return (
    <TaskContext.Provider
      value={{
        tasks,
        loading,
        addTask,
        completeTask,
        verifyTaskCompletion,
        verifyQuizCompletion,
        deleteTask,
        getTaskTransactionLink,
        generateTaskQuiz,
        verifyLeetCodeTask
      }}
    >
      {children}
      
      {/* Sharing dialog */}
      <Dialog open={shareDialogOpen} onOpenChange={setShareDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-500" />
              Share Your Achievement
            </DialogTitle>
          </DialogHeader>
          
          <div className="py-4">
            <p className="text-sm text-muted-foreground mb-4">
              Share your achievement on social media to earn bonus tokens!
            </p>
            
            <div className="flex justify-center gap-4">
              <Button 
                variant="outline" 
                className="flex items-center gap-2" 
                onClick={() => handleShare('twitter')}
              >
                <Twitter className="h-4 w-4" />
                Twitter
              </Button>
              
              <Button 
                variant="outline" 
                className="flex items-center gap-2"
                onClick={() => handleShare('linkedin')} 
              >
                <Linkedin className="h-4 w-4" />
                LinkedIn
              </Button>
              
              <Button 
                variant="outline" 
                className="flex items-center gap-2"
                onClick={() => handleShare('instagram')} 
              >
                <Instagram className="h-4 w-4" />
                Instagram
              </Button>
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              variant="ghost" 
              onClick={() => setShareDialogOpen(false)}
            >
              Skip
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* LeetCode Verification Error Dialog */}
      <Dialog open={leetCodeErrorDialogOpen} onOpenChange={setLeetCodeErrorDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-amber-500" />
              Problem Not Solved
            </DialogTitle>
            <DialogDescription>
              {leetCodeError?.message}
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4">
            <h3 className="text-sm font-medium mb-2">Your recent solved problems:</h3>
            <div className="space-y-2 max-h-[200px] overflow-y-auto">
              {leetCodeError?.recentSubmissions?.map((submission, index) => (
                <div key={index} className="bg-gray-800/50 p-2 rounded-md text-sm">
                  <p className="font-medium">{submission.title}</p>
                  <p className="text-xs text-gray-400">
                    Solved: {new Date(submission.timestamp * 1000).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
            
            <div className="mt-4 p-3 bg-blue-900/20 border border-blue-500/30 rounded-md">
              <p className="text-sm text-blue-400">
                Make sure you solve the exact problem specified in your task. Problem slugs must match exactly.
              </p>
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              onClick={() => setLeetCodeErrorDialogOpen(false)}
            >
              I Understand
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </TaskContext.Provider>
  );
};

export default TaskProvider;
