import React, { useState, useEffect } from 'react';
import { 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Loader, 
  ArrowRight, 
  RefreshCw, 
  Trophy, 
  AlertTriangle,
  Coins,
  ExternalLink
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { saveQuizAttempt, getQuizAttempts } from '@/services/firebase';
import { useWeb3 } from '@/contexts/PrivyWeb3Context';
import { useTasks } from '@/contexts/TaskContext';
import { Task } from '@/types';
import { QuizAnswer } from '@/services/quiz-service';

interface TaskQuizProps {
  task: Task;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  onFailure: () => void;
}

// Define our own interface for quiz questions to avoid conflicts
interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correct_answer: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  explanation?: string;
}

interface QuizAttemptRecord {
  userId: string;
  taskId: string;
  score: number;
  totalQuestions: number;
  passed: boolean;
  attemptNumber: number;
  timestamp: string;
  reward?: number;
  txHash?: string;
}

const TaskQuiz: React.FC<TaskQuizProps> = ({ task, open, onOpenChange, onSuccess, onFailure }) => {
  const { user, address } = useWeb3();
  const { generateTaskQuiz, verifyQuizCompletion } = useTasks();
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState(false);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [attemptNumber, setAttemptNumber] = useState(1);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [maxAttemptsReached, setMaxAttemptsReached] = useState(false);
  const [allOptions, setAllOptions] = useState<string[][]>([]);
  const [userAnswers, setUserAnswers] = useState<QuizAnswer[]>([]);
  const [verificationResult, setVerificationResult] = useState<{
    passed: boolean;
    reward?: number;
    txHash?: string;
  } | null>(null);
  const [attemptsResetTime, setAttemptsResetTime] = useState<Date | null>(null);
  
  // Initialize quiz when opened
  useEffect(() => {
    if (open && user) {
      console.log('Initializing quiz for task:', task.title);
      initializeQuiz();
    }
  }, [open, user]);
  
  const initializeQuiz = async () => {
    setLoading(true);
    try {
      // Check previous attempts, but only count those within the last 3 hours
      if (user?.id) {
        const previousAttempts = await getQuizAttempts(user.id, task.id);
        
        // Filter attempts to only include failed attempts from the last 3 hours
        const threeHoursAgo = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();
        const recentFailedAttempts = previousAttempts.filter(attempt => 
          !attempt.passed && attempt.timestamp > threeHoursAgo
        );
        
        console.log('All previous attempts:', previousAttempts.length);
        console.log('Recent failed attempts (last 3 hours):', recentFailedAttempts.length);
        
        // Find the most recent attempt timestamp
        let mostRecentTimestamp = '';
        if (previousAttempts.length > 0) {
          mostRecentTimestamp = previousAttempts[0].timestamp; // Assuming sorted by desc timestamp
        }
        
        // If user has 2+ failed attempts in the last 3 hours, block them
        if (recentFailedAttempts.length >= 2) {
          // Calculate when they can try again
          const oldestRecentAttempt = recentFailedAttempts[recentFailedAttempts.length - 1];
          const resetTime = new Date(new Date(oldestRecentAttempt.timestamp).getTime() + 3 * 60 * 60 * 1000);
          const resetTimeString = resetTime.toLocaleTimeString();
          
          console.log(`Maximum recent attempts reached. User can try again after ${resetTimeString}`);
          setMaxAttemptsReached(true);
          setAttemptsResetTime(resetTime);
          setLoading(false);
          return;
        }
        
        // Set attempt number based on recent failed attempts
        setAttemptNumber(recentFailedAttempts.length + 1);
      }
      
      console.log('Generating quiz for task:', task.title);
      
      // Use the Task context to generate quiz questions
      const quizQuestions = await generateTaskQuiz(task);
      
      console.log('Generated questions:', quizQuestions);
      
      if (!quizQuestions || quizQuestions.length === 0) {
        console.error('No questions generated');
        toast.error("Failed to generate quiz questions");
        onFailure();
        onOpenChange(false);
        return;
      }
      
      // Convert questions to the expected format
      const formattedQuestions: QuizQuestion[] = quizQuestions.map(q => ({
        id: q.id,
        question: q.question,
        options: q.options,
        correct_answer: q.correct_answer,
        difficulty: (q.difficulty as 'easy' | 'medium' | 'hard') || 'medium'
      }));
      
      setQuestions(formattedQuestions);
      
      // Prepare all options for each question
      const optionsArray = formattedQuestions.map(q => {
        // Make sure options exist and are in the right format
        if (q.options && Array.isArray(q.options)) {
          return [...q.options]; // Already shuffled by the backend
        }
        return ["No options available"];
      });
      
      setAllOptions(optionsArray);
      
      // Reset quiz state
      setCurrentQuestionIndex(0);
      setSelectedOption(null);
      setIsAnswerSubmitted(false);
      setCorrectAnswers(0);
      setQuizCompleted(false);
      setUserAnswers([]);
      setVerificationResult(null);
    } catch (error) {
      console.error("Error initializing quiz:", error);
      
      // Handle duplicate video error specifically
      if (error.message && error.message.includes('already completed a task with this video')) {
        toast.error(error.message, {
          duration: 8000,
          icon: '🔄'
        });
        onFailure();
        onOpenChange(false);
        return;
      }
      
      toast.error("Failed to load quiz. Please try again.");
      onFailure();
      onOpenChange(false);
    } finally {
      setLoading(false);
    }
  };
  
  const handleOptionSelect = (optionIndex: number) => {
    if (!isAnswerSubmitted) {
      setSelectedOption(optionIndex);
    }
  };
  
  const handleSubmitAnswer = () => {
    if (selectedOption === null) return;
    
    setIsAnswerSubmitted(true);
    
    const currentQuestion = questions[currentQuestionIndex];
    const selectedOptionText = allOptions[currentQuestionIndex][selectedOption];
    
    // Check if answer is correct
    const isCorrect = selectedOptionText === currentQuestion.correct_answer;
    
    if (isCorrect) {
      setCorrectAnswers(prev => prev + 1);
      console.log(`Correct answer! Current score: ${correctAnswers + 1}/${questions.length}`);
    } else {
      console.log(`Incorrect answer. Correct was: ${currentQuestion.correct_answer}`);
    }
    
    // Save this answer in the format expected by quizService
    const answer: QuizAnswer = {
      questionId: currentQuestion.id || `q-${currentQuestionIndex}`,
      answer: selectedOptionText
    };
    
    setUserAnswers(prev => [...prev, answer]);
  };
  
  const handleNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prevIndex => prevIndex + 1);
      setSelectedOption(null);
      setIsAnswerSubmitted(false);
    } else {
      finishQuiz();
    }
  };
  
  const finishQuiz = async () => {
    setQuizCompleted(true);
    setVerifying(true);
    
    try {
      // Verify quiz with backend
      if (user?.id && address) {
        console.log('Finishing quiz with correct answers:', correctAnswers, 'out of', questions.length);
        
        // Fix: Map answers to the correct format by iterating over userAnswers and finding 
        // the corresponding question from the questions array
        const formattedAnswers = userAnswers.map((answer, index) => {
          // Find the matching question by ID
          const question = questions.find(q => q.id === answer.questionId) || questions[index];
          const correctOptionText = question.correct_answer;
          const isCorrect = answer.answer === correctOptionText;
          
          return {
            questionId: answer.questionId,
            selectedAnswer: answer.answer,
            is_correct: isCorrect,
            difficulty: question.difficulty || 'medium'
          };
        });
        
        // Calculate local pass/fail criteria - at least 60% correct
        const correctCount = formattedAnswers.filter(a => a.is_correct).length;
        const passThreshold = Math.ceil(questions.length * 0.6);
        const localPassed = correctCount >= passThreshold;
        
        console.log(`Quiz evaluation - Correct: ${correctCount}/${questions.length}, Threshold: ${passThreshold}, Passed: ${localPassed}`);
        
        // Use the verifyQuizCompletion function from TaskContext with wallet address in original case format
        const success = await verifyQuizCompletion(task.id, formattedAnswers);
        
        // If backend verification was successful or local validation shows it should pass
        if (success || (correctAnswers >= passThreshold)) {
          setVerificationResult({
            passed: true,
            reward: task.reward,
            txHash: undefined // This will be handled by the TaskContext
          });
          
          // Save attempt to Firebase
          await saveQuizAttempt({
            userId: user.id,
            taskId: task.id,
            score: Math.round((correctAnswers / questions.length) * 100),
            totalQuestions: questions.length,
            passed: true,
            attemptNumber,
            timestamp: new Date().toISOString(),
            reward: task.reward
          });
          
          toast.success(`Quiz passed! You've earned ${task.reward} $LOKA tokens.`, {
            icon: <Coins className="h-4 w-4 text-yellow-500" />
          });
          
          // Wait a moment before closing
          setTimeout(() => {
            onSuccess();
            // Ensure the dialog is closed after success callback
            onOpenChange(false);
          }, 2000);
        } else {
          // Quiz failed
          setVerificationResult({
            passed: false
          });
          
          // Save failed attempt
          await saveQuizAttempt({
            userId: user.id,
            taskId: task.id,
            score: Math.round((correctAnswers / questions.length) * 100),
            totalQuestions: questions.length,
            passed: false,
            attemptNumber,
            timestamp: new Date().toISOString()
          });
          
          if (attemptNumber >= 2) {
            toast.error("Maximum attempts reached. Try another task.");
            setTimeout(() => {
              onFailure();
              // Ensure the dialog is closed after failure callback
              onOpenChange(false);
            }, 2000);
          }
        }
      }
    } catch (error) {
      console.error("Error verifying quiz:", error);
      toast.error("Failed to verify quiz results");
      // Ensure the dialog is closed if there's an error
      setTimeout(() => {
        onFailure();
        onOpenChange(false);
      }, 2000);
    } finally {
      setVerifying(false);
    }
  };
  
  const handleRetry = () => {
    const threeHoursAgo = new Date(Date.now() - 3 * 60 * 60 * 1000);
    
    // We should always allow a retry if we're within the attempt limit
    if (attemptNumber < 2) {
      setAttemptNumber(prev => prev + 1);
      initializeQuiz();
    } else {
      setMaxAttemptsReached(true);
    }
  };
  
  // Calculate progress percentage
  const progressPercentage = ((currentQuestionIndex + (isAnswerSubmitted ? 1 : 0)) / questions.length) * 100;
  
  // Shuffle array helper function
  const shuffleArray = <T,>(array: T[]): T[] => {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
  };
  
  const renderExplanation = () => {
    if (!isAnswerSubmitted || !questions[currentQuestionIndex]) return null;
    
    const currentQuestion = questions[currentQuestionIndex];
    const selectedAnswerText = selectedOption !== null ? allOptions[currentQuestionIndex][selectedOption] : '';
    const isCorrect = selectedAnswerText === currentQuestion.correct_answer;
    
    return (
      <div className={`p-3 rounded-md mt-3 ${isCorrect ? 'bg-green-500/10' : 'bg-red-500/10'}`}>
        <div className="flex items-start gap-2">
          {isCorrect ? (
            <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
          ) : (
            <XCircle className="h-5 w-5 text-red-500 mt-0.5" />
          )}
          <div>
            <div className={isCorrect ? 'text-green-500' : 'text-red-500'}>
              {isCorrect ? 'Correct!' : 'Incorrect!'}
            </div>
            {!isCorrect && (
              <div className="text-sm text-gray-300 mt-1">
                The correct answer is: <span className="font-semibold">{currentQuestion.correct_answer}</span>
              </div>
            )}
            {currentQuestion.explanation && (
              <div className="text-sm text-gray-300 mt-2">
                {currentQuestion.explanation}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };
  
  // Handle the Close button in the quiz results dialog
  const handleCloseQuiz = () => {
    if (verificationResult?.passed || correctAnswers >= Math.ceil(questions.length * 0.6)) {
      onSuccess();
    } else {
      onFailure();
    }
    onOpenChange(false);
  };
  
  if (loading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="glass-card border-brand-purple/20">
          <div className="py-10 flex flex-col items-center justify-center">
            <Loader className="h-10 w-10 animate-spin text-brand-purple mb-4" />
            <p>Loading quiz questions...</p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }
  
  if (maxAttemptsReached) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="glass-card border-brand-purple/20">
          <DialogHeader>
            <DialogTitle className="text-xl text-center">Maximum Attempts Reached</DialogTitle>
          </DialogHeader>
          
          <div className="py-6 flex flex-col items-center">
            <AlertTriangle className="h-16 w-16 text-yellow-400 mb-4" />
            <p className="text-center mb-4">
              You've already used all your attempts for this quiz. 
            </p>
            
            {attemptsResetTime ? (
              <div className="bg-brand-dark-lighter/50 rounded-md p-3 text-sm mb-4">
                <p className="text-center">
                  You can try again after{' '}
                  <span className="font-semibold text-brand-purple">
                    {attemptsResetTime.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}
                  </span>.
                </p>
              </div>
            ) : (
              <p className="text-center text-sm text-gray-400 mb-4">
                You need to wait 3 hours before trying this quiz again.
              </p>
            )}
            
            <p className="text-center text-sm text-gray-400">
              Try another task or revisit the learning material to improve your knowledge.
            </p>
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => {
                onFailure();
                onOpenChange(false);
              }}
              className="w-full"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-card border-brand-purple/20 max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl">Knowledge Check: {task.title}</DialogTitle>
        </DialogHeader>
        
        {!quizCompleted ? (
          <>
            <div className="mb-4">
              <div className="flex justify-between text-sm mb-1">
                <span>Question {currentQuestionIndex + 1} of {questions.length}</span>
                <span>Attempt {attemptNumber}/2</span>
              </div>
              <Progress value={progressPercentage} className="h-2" />
            </div>
            
            <div className="py-2">
              <div className="mb-6">
                <h3 className="text-lg font-medium mb-1">
                  {questions[currentQuestionIndex]?.question}
                </h3>
                <p className="text-sm text-gray-400">
                  Select the best answer
                </p>
              </div>
              
              <div className="space-y-3">
                {allOptions[currentQuestionIndex]?.map((option, idx) => {
                  const currentQuestion = questions[currentQuestionIndex];
                  const isCorrectOption = currentQuestion.correct_answer === option;
                  
                  return (
                    <div
                      key={idx}
                      className={`p-3 rounded-md border cursor-pointer transition-colors ${
                        selectedOption === idx
                          ? "border-brand-purple bg-brand-purple/10"
                          : "border-gray-700 hover:border-gray-500"
                      } ${
                        isAnswerSubmitted
                          ? isCorrectOption
                            ? "border-green-500 bg-green-500/10"
                            : selectedOption === idx
                              ? "border-red-500 bg-red-500/10"
                              : ""
                          : ""
                      }`}
                      onClick={() => handleOptionSelect(idx)}
                    >
                      <div className="flex items-start">
                        <div className="flex-1">{option}</div>
                        
                        {isAnswerSubmitted && (
                          <>
                            {isCorrectOption && (
                              <CheckCircle2 className="h-5 w-5 text-green-500 ml-2 flex-shrink-0" />
                            )}
                            {selectedOption === idx && !isCorrectOption && (
                              <XCircle className="h-5 w-5 text-red-500 ml-2 flex-shrink-0" />
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            
            <DialogFooter>
              {!isAnswerSubmitted ? (
                <Button
                  className="purple-gradient"
                  disabled={selectedOption === null}
                  onClick={handleSubmitAnswer}
                >
                  Submit Answer
                </Button>
              ) : (
                <Button
                  className="purple-gradient"
                  onClick={handleNextQuestion}
                >
                  {currentQuestionIndex < questions.length - 1 ? (
                    <>
                      Next Question
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  ) : (
                    "Complete Quiz"
                  )}
                </Button>
              )}
            </DialogFooter>
          </>
        ) : verifying ? (
          <div className="py-10 flex flex-col items-center justify-center">
            <Loader className="h-10 w-10 animate-spin text-brand-purple mb-4" />
            <p>Verifying your answers and processing rewards...</p>
          </div>
        ) : verificationResult ? (
          <div className="py-4">
            <div className="flex flex-col items-center mb-6">
              {verificationResult.passed || correctAnswers >= Math.ceil(questions.length * 0.6) ? (
                <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center mb-4">
                  <Trophy className="h-10 w-10 text-yellow-400" />
                </div>
              ) : (
                <div className="w-20 h-20 rounded-full bg-orange-500/20 flex items-center justify-center mb-4">
                  <AlertCircle className="h-10 w-10 text-orange-400" />
                </div>
              )}
              
              <h3 className="text-xl font-bold mb-2">
                {verificationResult.passed || correctAnswers >= Math.ceil(questions.length * 0.6)
                  ? "Quiz Passed!"
                  : "Keep Learning"
                }
              </h3>
              
              <div className="text-center mb-4">
                <p className="text-2xl font-bold">
                  {correctAnswers} / {questions.length}
                </p>
                <p className="text-sm text-gray-400">
                  {verificationResult.passed || correctAnswers >= Math.ceil(questions.length * 0.6)
                    ? `Great job! You've earned ${verificationResult.reward || task.reward}+ $LOKA tokens based on your score.`
                    : `You need ${Math.ceil(questions.length * 0.6)} correct answers to pass.`
                  }
                </p>
              </div>
            </div>
            
            <DialogFooter>
              {!verificationResult.passed && correctAnswers < Math.ceil(questions.length * 0.6) && attemptNumber < 2 ? (
                <Button onClick={handleRetry} className="w-full purple-gradient">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Try Again
                </Button>
              ) : (
                <Button 
                  onClick={handleCloseQuiz} 
                  className="w-full purple-gradient"
                >
                  Close
                </Button>
              )}
            </DialogFooter>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
};

export default TaskQuiz;
