import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useWeb3 } from '@/contexts/PrivyWeb3Context';
import { generateQuizQuestions, saveQuizAttempt, updateQuizAttempt, evaluateCodingAnswer, saveLeaderboardEntry, QuizQuestion, QuizAttempt, CodingEvaluation, LeaderboardEntry } from '@/services/quiz-service';
import { Contest } from '@/services/ContestService';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertCircle, CheckCircle, Clock, Code, FileQuestion, Trophy, XCircle, CheckSquare, Circle, ArrowRight, Lightbulb, Zap, BarChart3, ScrollText } from 'lucide-react';
import { saveUserActivity, saveUserTransaction } from '@/services/firebase';
import CodeEditor from '@/components/ui/code-editor';
import QuizLeaderboard from './QuizLeaderboard';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';

interface QuizInterfaceProps {
  contest: Contest;
  onComplete: () => void;
  onClose: () => void;
}

const QuizInterface: React.FC<QuizInterfaceProps> = ({ contest, onComplete, onClose }) => {
  const navigate = useNavigate();
  const { user } = useWeb3();
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const isCodingContest = contest.contestType === 'coding';
  const [timeRemaining, setTimeRemaining] = useState(isCodingContest ? null : 600); // No time limit for coding contests
  const [timeSpent, setTimeSpent] = useState(0); // Track time spent for coding contests
  const [quizAttemptId, setQuizAttemptId] = useState<string | null>(null);
  const [showResults, setShowResults] = useState(false);
  const [score, setScore] = useState(0);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showScoreModal, setShowScoreModal] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [startTime] = useState(new Date());
  const [codingAnswer, setCodingAnswer] = useState('');
  const [activeTab, setActiveTab] = useState<string>('question');
  const [codeEvaluation, setCodeEvaluation] = useState<CodingEvaluation | null>(null);
  const [evaluatingCode, setEvaluatingCode] = useState(false);
  const [answeredQuestions, setAnsweredQuestions] = useState<Record<string, boolean>>({});
  const [feedbackVisible, setFeedbackVisible] = useState<boolean>(false);
  const [showExplanation, setShowExplanation] = useState<boolean>(false);
  const [canContinue, setCanContinue] = useState<boolean>(false);
  const [evaluationMap, setEvaluationMap] = useState<Map<string, any>>(new Map());
  const [showCodeFeedbackModal, setShowCodeFeedbackModal] = useState(false);
  const [selectedQuestionForFeedback, setSelectedQuestionForFeedback] = useState<QuizQuestion | null>(null);
  const [codeFeedbackDetails, setCodeFeedbackDetails] = useState<{
    performance: string[];
    bestPractices: string[];
    alternatives: string[];
    complexity: string;
  } | null>(null);
  
  const currentQuestion = questions.length > 0 ? questions[currentQuestionIndex] : undefined;
  const isLastQuestion = currentQuestionIndex === questions.length - 1;
  
  useEffect(() => {
    // If we have questions but currentQuestion is undefined,
    // reset to the first question as a safety check
    if (questions.length > 0 && !currentQuestion && currentQuestionIndex >= questions.length) {
      console.log("Resetting question index because current question is undefined", {
        questionsLength: questions.length,
        currentIndex: currentQuestionIndex
      });
      setCurrentQuestionIndex(0);
    }
  }, [questions, currentQuestionIndex, currentQuestion]);
  
  // Appropriate terminology based on contest type
  const itemLabel = isCodingContest ? "Problem" : "Question";
  
  // Format time as MM:SS
  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };
  
  // Load questions
  useEffect(() => {
    const loadQuestions = async () => {
      if (!contest || !user) {
        console.error("Missing contest or user data for quiz:", { 
          contestExists: !!contest, 
          userExists: !!user,
          contestId: contest?.id,
          contestType: contest?.contestType
        });
        
        // Set loading to false even when there's an error
        setLoading(false);
        
        // Show a more helpful error message to the user
        if (!user) {
          toast.error("Please log in to take the quiz");
        } else if (!contest) {
          toast.error("Contest information is missing");
        }
        
        return;
      }
      
      console.log("QuizInterface - Starting to load questions for contest:", contest.id, "type:", contest.contestType);
      
      try {
        setLoading(true);
        
        // Generate questions based on contest type and theme
        const isCodingContest = contest.contestType === 'coding';
        
        // Explicitly set number of questions - only 1 for coding contests
        const questionCount = isCodingContest ? 1 : 10;
        
        // Prepare theme data with structured format for improved context
        let enhancedTheme = contest.theme || contest.title;
        
        // Create a specific question based on the contest title for coding contests
        if (isCodingContest) {
          // Use title and description to form a precise question
          enhancedTheme = `${contest.title} - ${contest.description}`;
          
          // Add specific instruction to use the exact contest title as the question
          enhancedTheme += ` - CREATE EXACTLY ONE QUESTION THAT DIRECTLY IMPLEMENTS: ${contest.title}`;
        } else {
          // For non-coding contests, use the structured format with separators
          if (contest.title && contest.description) {
            enhancedTheme = `${contest.title}||${contest.description}`;
            
            // Add theme as third part if available
            if (contest.theme) {
              enhancedTheme += `||${contest.theme}`;
            }
          }
        }
        
        console.log("QuizInterface - Using enhanced theme for quiz generation:", enhancedTheme);
        
        try {
          const generatedQuestions = await generateQuizQuestions(
            enhancedTheme,
            contest.contestType as 'coding' | 'video' | 'other',
            questionCount // Only generate 1 question for coding contests
          );
          
          console.log(`QuizInterface - Successfully generated ${generatedQuestions.length} questions`);
          
          if (isCodingContest) {
            // For coding contests, ensure we use only the first question and set appropriate test cases
            const codingQuestion = generatedQuestions[0];
            
            if (codingQuestion) {
              // Create tailored test cases based on the contest title or description
              const contestTitleLower = contest.title.toLowerCase();
              const contestDescLower = (contest.description || '').toLowerCase();
              
              // Normalize the language to lowercase for consistency
              codingQuestion.language = (codingQuestion.language || 'javascript').toLowerCase();
              
              // Handle common coding exercises
              if (contestTitleLower.includes("hello world") || contestDescLower.includes("hello world")) {
                // Hello World exercise
                codingQuestion.question = "Write a program that prints 'Hello World' to the console.";
                codingQuestion.difficulty = "easy";
                codingQuestion.testCases = [
                  {
                    input: "",
                    expectedOutput: "Hello World"
                  }
                ];
                
                // The starter code will be provided by the CodeEditor component
                // based on the selected language, so we're just setting a blank template
                codingQuestion.code = "";
                
                // Set the questions to just this one
                setQuestions([codingQuestion]);
                
                // Initialize coding answer with empty string to let CodeEditor use its template
                setCodingAnswer("");
              } else if (contestTitleLower.includes("fibonacci") || contestDescLower.includes("fibonacci")) {
                // Fibonacci exercise
                codingQuestion.question = "Write a function to generate the n-th Fibonacci number.";
                codingQuestion.difficulty = "medium";
                codingQuestion.testCases = [
                  {
                    input: "5",
                    expectedOutput: "5"
                  },
                  {
                    input: "10",
                    expectedOutput: "55"
                  }
                ];
                
                if (codingQuestion.language === "python") {
                  codingQuestion.code = "def fibonacci(n):\n  # Write your code here\n  pass\n\n# Example usage:\n# print(fibonacci(5))";
                } else if (codingQuestion.language === "javascript") {
                  codingQuestion.code = "function fibonacci(n) {\n  // Write your code here\n}\n\n// Example usage:\n// console.log(fibonacci(5));";
                }
              } else if (contestTitleLower.includes("palindrome") || contestDescLower.includes("palindrome")) {
                // Palindrome exercise
                codingQuestion.question = "Write a function to check if a string is a palindrome (reads the same forwards and backwards).";
                codingQuestion.difficulty = "easy";
                codingQuestion.testCases = [
                  {
                    input: "racecar",
                    expectedOutput: "true"
                  },
                  {
                    input: "hello",
                    expectedOutput: "false"
                  }
                ];
              } else {
                // If no specific type is detected, make sure test cases are reasonable
                if (!codingQuestion.testCases || codingQuestion.testCases.length === 0) {
                  // Provide default test cases if none exist
                  codingQuestion.testCases = [
                    {
                      input: "Sample input",
                      expectedOutput: "Expected output"
                    }
                  ];
                }
                
                // Ensure we have starter code
                if (!codingQuestion.code || codingQuestion.code.trim() === "") {
                  if (codingQuestion.language === "python") {
                    codingQuestion.code = "# Write your solution here\n\n";
                  } else if (codingQuestion.language === "javascript") {
                    codingQuestion.code = "// Write your solution here\n\n";
                  } else if (codingQuestion.language === "java") {
                    codingQuestion.code = "// Write your solution here\npublic class Solution {\n  // Your code here\n}";
                  } else {
                    codingQuestion.code = "// Write your solution here\n\n";
                  }
                }
              }
              
              // Initialize coding answer
              if (codingQuestion.code) {
                setCodingAnswer(codingQuestion.code);
              }
              
              // Set the questions to just this one if not already set
              if (questions.length === 0) {
                setQuestions([codingQuestion]);
              }
              
              console.log("QuizInterface - Set initial coding answer for question");
            } else {
              console.error("No coding question was generated");
              toast.error("Failed to load coding challenge");
            }
          } else {
            // For other contest types, we can use the questions as generated
            setQuestions(generatedQuestions);
          }
        } catch (questionError) {
          console.error("QuizInterface - Error generating questions:", questionError);
          toast.error("Failed to load quiz questions. Please try again.");
          throw questionError;
        }
        
        // Create quiz attempt record
        try {
          const attempt: QuizAttempt = {
            userId: user.id,
            contestId: contest.id,
            startTime: new Date().toISOString(),
            completed: false
          };
          
          const attemptId = await saveQuizAttempt(attempt);
          console.log("QuizInterface - Created quiz attempt:", attemptId);
          setQuizAttemptId(attemptId);
        } catch (attemptError) {
          console.error("QuizInterface - Error saving quiz attempt:", attemptError);
          toast.error("Failed to save your quiz attempt. Your progress may not be tracked.");
        }
        
      } catch (error) {
        console.error('QuizInterface - Error loading quiz:', error);
        toast.error('Failed to load quiz questions');
      } finally {
        setLoading(false);
      }
    };
    
    loadQuestions();
  }, [contest, user]);
  
  // For coding contests, track elapsed time
  useEffect(() => {
    if (loading || showResults || !isCodingContest) return;
    
    const timer = setInterval(() => {
      setTimeSpent(prev => prev + 1);
    }, 1000);
    
    return () => clearInterval(timer);
  }, [loading, showResults, isCodingContest]);
  
  // Timer countdown for quiz contests
  useEffect(() => {
    if (loading || showResults || isCodingContest || !timeRemaining) return;
    
    const timer = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleTimeUp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    
    return () => clearInterval(timer);
  }, [loading, showResults, isCodingContest, timeRemaining]);
  
  // Handle time up
  const handleTimeUp = useCallback(async () => {
    if (!quizAttemptId || !user) return;
    
    try {
      // Update quiz attempt
      await updateQuizAttempt(quizAttemptId, {
        endTime: new Date().toISOString(),
        completed: true,
        answers,
        score: 0,
        timeSpent: 600 // Max time
      });
      
      // Show results
      setScore(0);
      setShowResults(true);
      
      toast.error('Time is up!', {
        description: 'You ran out of time to complete the quiz.'
      });
      
    } catch (error) {
      console.error('Error handling time up:', error);
    }
  }, [quizAttemptId, answers, user]);
  
  // Handle answer selection
  const handleAnswerSelect = (questionId: string, answer: string) => {
    if (!questionId) return;
    
    // Get the current question
    const question = questions.find(q => q.id === questionId);
    
    if (!question) return;
    
    // Store the answer
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }));
    
    // For multiple-choice questions, provide immediate feedback
    if (question?.type === 'multiple-choice') {
      // Check if the answer is correct
      const isCorrect = answer === question.correctAnswer;
      
      // Update the answered questions state
      setAnsweredQuestions(prev => ({
        ...prev,
        [questionId]: isCorrect
      }));
      
      // Show feedback
      setFeedbackVisible(true);
      setShowExplanation(true);
      setCanContinue(true);
      
      // Show toast with feedback
      if (isCorrect) {
        toast.success('Correct answer!', {
          duration: 2000,
        });
      } else {
        toast.error('Incorrect answer. The correct answer has been highlighted.', {
          duration: 2000,
        });
      }
    }
  };
  
  // Handle coding answer change
  const handleCodingAnswerChange = (value: string) => {
    setCodingAnswer(value);
    
    // Update answers state
    if (currentQuestion) {
      setAnswers(prev => ({
        ...prev,
        [currentQuestion.id]: value
      }));
    }
  };
  
  // Run code to test
  const handleRunCode = async (code: string) => {
    if (!currentQuestion || currentQuestion.type !== 'coding') return;
    
    try {
      setEvaluatingCode(true);
      
      // Get the correct language from the document
      // We need to detect from the code since the language selector might be different
      let detectedLanguage = currentQuestion.language || 'javascript';
      
      // Try to detect language from code
      if (code.includes('print("') || code.includes("print('") || code.trim().startsWith('# ')) {
        detectedLanguage = 'python';
      } else if (code.includes('System.out.println') || code.includes('public class')) {
        detectedLanguage = 'java';
      } else if (code.includes('console.log')) {
        detectedLanguage = 'javascript';
      } else if (code.includes('std::cout') || code.includes('#include')) {
        detectedLanguage = 'cpp';
      }
      
      console.log(`Detected language for evaluation: ${detectedLanguage}`);
      
      // Check if this is a Hello World problem
      const isHelloWorldProblem = 
        currentQuestion.question.toLowerCase().includes('hello world') ||
        currentQuestion.testCases?.some(tc => tc.expectedOutput.includes('Hello World'));
      
      // For Hello World problems, check common solutions directly
      if (isHelloWorldProblem) {
        let isCorrect = false;
        let customFeedback = "";
        
        if (detectedLanguage === 'python') {
          // More flexible Python detection
          isCorrect = 
            code.includes('print("Hello World")') || 
            code.includes("print('Hello World')") ||
            // Handle single/double quotes and different whitespace
            Boolean(code.match(/print\s*\(\s*['"]Hello\s*World['"]\s*\)/));
        } else if (detectedLanguage === 'javascript') {
          // More flexible JavaScript detection
          isCorrect = 
            code.includes('console.log("Hello World")') || 
            code.includes("console.log('Hello World')") ||
            // Handle single/double quotes and different whitespace
            Boolean(code.match(/console\.log\s*\(\s*['"]Hello\s*World['"]\s*\)/));
        } else if (detectedLanguage === 'java') {
          // More flexible Java detection
          isCorrect = 
            code.includes('System.out.println("Hello World")') ||
            // Handle different whitespace
            Boolean(code.match(/System\.out\.println\s*\(\s*"Hello\s*World"\s*\)/));
        } else if (detectedLanguage === 'cpp') {
          // More flexible C++ detection
          isCorrect = 
            code.includes('std::cout << "Hello World"') || 
            code.includes('cout << "Hello World"') ||
            // Handle different whitespace and endl or \n
            (Boolean(code.match(/(?:std::)?cout\s*<<\s*"Hello\s*World"/)) && 
            (code.includes('endl') || code.includes('\\n')));
        }
        
        if (!isCorrect) {
          // Provide language-specific feedback
          if (detectedLanguage === 'python' && code.includes('print')) {
            customFeedback = 'Make sure your output exactly matches "Hello World" with proper capitalization.';
          } else if (detectedLanguage === 'javascript' && code.includes('print(')) {
            customFeedback = 'In JavaScript, use console.log() instead of print() to output to the console.';
          }
        }
        
        // If we have specific feedback, use our local evaluation
        if (customFeedback) {
          // Create a custom evaluation result
          const customEvaluation: CodingEvaluation = {
            correct: false,
            score: 30,
            feedback: customFeedback,
            criteriaScores: {
              correctness: 0,
              efficiency: 20,
              codeQuality: 10
            },
            passed: false
          };
          
          setCodeEvaluation(customEvaluation);
          setActiveTab('results');
          setEvaluatingCode(false);
          return;
        }
      }
      
      // Update the question with the detected language before evaluation
      const questionWithLanguage = {
        ...currentQuestion,
        language: detectedLanguage
      };
      
      // Evaluate the code with the AI service
      const evaluation = await evaluateCodingAnswer(questionWithLanguage, code);
      
      // Add a passed property based on score
      const evaluationWithPassedStatus = {
        ...evaluation,
        passed: evaluation.correct || evaluation.score >= 80
      };
      
      setCodeEvaluation(evaluationWithPassedStatus);
      
      // Switch to results tab
      setActiveTab('results');
      
    } catch (error) {
      console.error('Error evaluating code:', error);
      toast.error('Failed to evaluate code');
    } finally {
      setEvaluatingCode(false);
    }
  };
  
  // Handle next question with reset of feedback state
  const handleNextQuestion = () => {
    if (questions.length === 0) return;
    
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      
      // Reset feedback state
      setFeedbackVisible(false);
      setShowExplanation(false);
      setCanContinue(false);
      
      // If next question is a coding question, initialize editor
      const nextQuestion = questions[currentQuestionIndex + 1];
      if (nextQuestion && nextQuestion.type === 'coding') {
        setCodingAnswer(answers[nextQuestion.id] || nextQuestion.code || '');
        setActiveTab('question');
      }
    }
  };
  
  // Handle previous question with reset of feedback state
  const handlePrevQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
      
      // Check if the previous question was already answered
      const prevQuestionId = questions[currentQuestionIndex - 1]?.id;
      const wasAnswered = prevQuestionId && (prevQuestionId in answers);
      
      // Set feedback states based on whether the question was already answered
      setFeedbackVisible(wasAnswered);
      setShowExplanation(wasAnswered);
      setCanContinue(wasAnswered);
      
      // Reset code evaluation
      setCodeEvaluation(null);
      setActiveTab('question');
      
      // Reset coding answer if previous question is coding
      if (questions[currentQuestionIndex - 1]?.type === 'coding') {
        // Use saved answer or default code
        const savedAnswer = answers[questions[currentQuestionIndex - 1].id];
        setCodingAnswer(savedAnswer || questions[currentQuestionIndex - 1].code || '');
      }
    }
  };
  
  // Submit quiz
  const handleSubmitQuiz = async () => {
    if (!quizAttemptId || !user) {
      toast.error("User information is missing. Please try again or log in.");
      return;
    }
    
    try {
      setSubmitting(true);
      
      // Calculate time spent
      const endTime = new Date();
      const timeSpentMs = endTime.getTime() - startTime.getTime();
      const timeSpentSeconds = isCodingContest ? timeSpent : Math.floor(timeSpentMs / 1000);
      
      // Calculate score based on answers
      let totalScore = 0;
      let correctAnswers = 0;
      let correctQuestionIds: string[] = [];
      let wrongQuestionIds: string[] = [];
      
      // Ensure we have questions to evaluate
      if (questions.length === 0) {
        throw new Error("No questions found to evaluate");
      }
      
      // For Hello World contests, do a direct check instead of relying on evaluationMap
      const isHelloWorldContest = 
        isCodingContest && 
        questions.length === 1 && 
        questions[0].question.toLowerCase().includes('hello world');
      
      // If this is a Hello World contest, check the answer directly
      if (isHelloWorldContest && questions[0] && questions[0].id) {
        const question = questions[0];
        const userAnswer = answers[question.id] || '';
        
        // Determine the expected language
        const language = question.language?.toLowerCase() || 'javascript';
        
        // Check if the answer is correct for this language
        let isCorrect = false;
        
        if (language === 'python') {
          isCorrect = 
            userAnswer.includes('print("Hello World")') || 
            userAnswer.includes("print('Hello World')") ||
            Boolean(userAnswer.match(/print\s*\(\s*['"]Hello\s*World['"]\s*\)/));
        } else if (language === 'javascript') {
          isCorrect = 
            userAnswer.includes('console.log("Hello World")') || 
            userAnswer.includes("console.log('Hello World')") ||
            Boolean(userAnswer.match(/console\.log\s*\(\s*['"]Hello\s*World['"]\s*\)/));
        } else if (language === 'java') {
          isCorrect = 
            userAnswer.includes('System.out.println("Hello World")') ||
            Boolean(userAnswer.match(/System\.out\.println\s*\(\s*"Hello\s*World"\s*\)/));
        } else if (language === 'cpp') {
          isCorrect = 
            userAnswer.includes('std::cout << "Hello World"') || 
            userAnswer.includes('cout << "Hello World"') ||
            (Boolean(userAnswer.match(/(?:std::)?cout\s*<<\s*"Hello\s*World"/)) && 
            (userAnswer.includes('endl') || userAnswer.includes('\\n')));
        }
        
        if (isCorrect) {
          totalScore = 100;
          correctAnswers = 1;
          correctQuestionIds = [question.id];
        } else {
          totalScore = 0;
          correctAnswers = 0;
          wrongQuestionIds = [question.id];
        }
        
        // Use the score directly
        const normalizedScore = totalScore;
        
        // Update the attempt with final results
        await updateQuizAttempt(quizAttemptId, {
          endTime: new Date().toISOString(),
          completed: true,
          answers,
          score: normalizedScore,
          timeSpent: timeSpentSeconds
        });
        
        // Set correct/wrong counts for display
        setCorrectCount(correctAnswers);
        setWrongCount(questions.length - correctAnswers);
        
        // Show results
        setScore(normalizedScore);
        setShowResults(true);
        
        // Update UI and complete
        setShowScoreModal(true);
        if (isCodingContest) {
          setShowCodeFeedbackModal(true);
        }
        onComplete && onComplete();
        
        // Show toast
        toast.success(`Challenge completed! You scored ${normalizedScore}%`, {
          description: `You solved ${correctAnswers} out of ${questions.length} problems correctly.`
        });
        
        setSubmitting(false);
        return;
      }
      
      // Continue with normal evaluation for other contests
      // Array to store all evaluation promises
      const evaluationPromises = [];
      
      // First pass: evaluate all coding questions asynchronously
      for (const question of questions) {
        if (!question || !question.id) {
          console.error("Invalid question object found:", question);
          continue;
        }
        
        const userAnswer = answers[question.id];
        
        // Skip questions without answers
        if (!userAnswer) {
          console.log(`No answer provided for question ${question.id}`);
          continue;
        }
        
        if (question.type === 'coding') {
          console.log(`Evaluating coding answer for question ${question.id}`);
          // Queue evaluation promise
          evaluationPromises.push(
            evaluateCodingAnswer(question, userAnswer)
              .then(evaluation => ({
                questionId: question.id,
                evaluation
              }))
              .catch(error => {
                console.error(`Error evaluating coding answer for question ${question.id}:`, error);
                return {
                  questionId: question.id,
                  evaluation: {
                    correct: false,
                    score: 0,
                    feedback: "Error evaluating your code. Please try again."
                  }
                };
              })
          );
        }
      }
      
      // Wait for all coding evaluations
      const evaluationResults = await Promise.all(evaluationPromises);
      
      // Process evaluation results
      const newEvaluationMap = new Map();
      for (const result of evaluationResults) {
        newEvaluationMap.set(result.questionId, result.evaluation);
      }
      setEvaluationMap(newEvaluationMap);
      
      // Second pass: count correct answers and calculate score
      for (const question of questions) {
        if (!question || !question.id) continue;
        
        const userAnswer = answers[question.id];
        
        if (!userAnswer) continue;
        
        let isCorrect = false;
        
        if (question.type === 'multiple-choice') {
          isCorrect = userAnswer === question.correctAnswer;
          
          if (isCorrect) {
            totalScore += 10;
            correctAnswers++;
            correctQuestionIds.push(question.id);
          } else {
            wrongQuestionIds.push(question.id);
          }
        } else if (question.type === 'coding') {
          const evaluation = newEvaluationMap.get(question.id);
          
          if (evaluation?.passed || evaluation?.correct) {
            isCorrect = true;
            totalScore += 10;
            correctAnswers++;
            correctQuestionIds.push(question.id);
          } else {
            wrongQuestionIds.push(question.id);
          }
        }
      }
      
      // For coding contests with only one question, adjust the score calculation
      if (isCodingContest && questions.length === 1) {
        const singleQuestion = questions[0];
        const evaluation = newEvaluationMap.get(singleQuestion.id);
        
        // If we have an evaluation with a score property, use that score directly (0-100)
        if (evaluation && typeof evaluation.score === 'number') {
          totalScore = evaluation.score;
          correctAnswers = evaluation.correct || evaluation.score > 50 ? 1 : 0;
          
          if (correctAnswers > 0) {
            correctQuestionIds = [singleQuestion.id];
            wrongQuestionIds = [];
          } else {
            correctQuestionIds = [];
            wrongQuestionIds = [singleQuestion.id];
          }
        }
      } else {
        // Calculate normalized score (0-100) for multi-question quizzes
        const totalPossibleScore = questions.length * 10;
        totalScore = Math.round((totalScore / totalPossibleScore) * 100);
      }
      
      // Ensure score is within bounds
      const normalizedScore = Math.max(0, Math.min(100, totalScore));
      
      // Update the attempt with final results
      await updateQuizAttempt(quizAttemptId, {
        endTime: new Date().toISOString(),
        completed: true,
        answers,
        score: normalizedScore,
        timeSpent: timeSpentSeconds
      });
      
      // Record activity
      try {
        await saveUserActivity({
          id: `act-quiz-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
          userId: user.id,
          type: isCodingContest ? 'contest' : 'contest',
          title: `Completed ${isCodingContest ? 'Coding Challenge' : 'Quiz'}: ${contest.title}`,
          description: `Scored ${normalizedScore}% on ${contest.title}`,
          date: new Date().toISOString(),
          tokensEarned: 0,
          details: {
            contestId: contest.id,
            contestTitle: contest.title,
            score: normalizedScore,
            timeSpent: timeSpentSeconds
          }
        });
      } catch (activityError) {
        console.error('Error saving activity:', activityError);
        // Continue with submission process
      }
      
      // Save to leaderboard
      try {
        const leaderboardEntry: LeaderboardEntry = {
          userId: user.id,
          username: user.username || 'Anonymous',
          avatarUrl: user.avatarUrl || '',
          contestId: contest.id,
          score: normalizedScore,
          timeSpent: timeSpentSeconds,
          completedAt: new Date().toISOString()
        };
        
        await saveLeaderboardEntry(leaderboardEntry).catch(err => {
          // Log but continue even if there's an error saving to leaderboard
          console.error('Warning: Could not save to leaderboard, but quiz is still completed', err);
          toast.warning('Your score could not be added to the leaderboard, but your quiz is completed.');
        });
      } catch (leaderboardError) {
        // Log but don't block completion if leaderboard fails
        console.error('Error saving to leaderboard:', leaderboardError);
        // Continue with the completion process
      }
      
      // Award tokens if available in the future
      
      // If this is a coding contest, prepare feedback details for the first coding question
      if (isCodingContest && questions.length > 0) {
        const codingQuestions = questions.filter(q => q.type === 'coding');
        if (codingQuestions.length > 0) {
          const firstCodingQuestion = codingQuestions[0];
          const evaluation = newEvaluationMap.get(firstCodingQuestion.id);
          
          if (evaluation) {
            // Extract and expand feedback from evaluation
            setSelectedQuestionForFeedback(firstCodingQuestion);
            setCodeFeedbackDetails({
              performance: [
                "Time complexity analysis of your solution",
                "Memory usage optimization suggestions",
                evaluation.feedback || "Your solution's performance could be improved"
              ],
              bestPractices: [
                "Use descriptive variable names for better readability",
                "Add comments to explain complex logic",
                "Consider breaking down complex functions into smaller ones"
              ],
              alternatives: [
                "Consider using a different algorithm approach",
                "Try implementing with different data structures",
                "Explore recursive vs. iterative solutions"
              ],
              complexity: evaluation.complexity || "O(n) - Linear time complexity"
            });
          }
        }
      }
      
      // Set correct/wrong counts for display
      setCorrectCount(correctAnswers);
      setWrongCount(questions.length - correctAnswers);
      
      // Show results
      setScore(normalizedScore);
      setShowResults(true);
      
      // Show score modal with detailed feedback
      setShowScoreModal(true);
      
      // For coding contests, also show the code feedback modal
      if (isCodingContest) {
        setShowCodeFeedbackModal(true);
      }
      
      // Notify completion
      onComplete && onComplete();
      
      // Show toast with appropriate message based on contest type
      if (isCodingContest) {
        toast.success(`Challenge completed! You scored ${normalizedScore}%`, {
          description: `You solved ${correctAnswers} out of ${questions.length} problems correctly.`
        });
      } else {
        toast.success(`Quiz completed! You scored ${normalizedScore}%`, {
          description: `You got ${correctAnswers} out of ${questions.length} questions correct.`
        });
      }
      
    } catch (error) {
      console.error('Error submitting quiz:', error);
      toast.error(`Failed to submit ${isCodingContest ? 'challenge' : 'quiz'}.`);
      
      // Show results anyway if we have answers
      if (Object.keys(answers).length > 0) {
        setScore(calculateScore());
        setShowResults(true);
      }
    } finally {
      setSubmitting(false);
    }
  };
  
  // Helper function to calculate score based on current answers
  const calculateScore = () => {
    let totalScore = 0;
    let totalAnswered = 0;
    
    for (const question of questions) {
      const userAnswer = answers[question.id];
      if (!userAnswer) continue;
      
      totalAnswered++;
      
      if (question.type === 'multiple-choice' && userAnswer === question.correctAnswer) {
        totalScore += 10;
      }
    }
    
    return totalAnswered > 0 
      ? Math.round((totalScore / (totalAnswered * 10)) * 100)
      : 0;
  };
  
  // Helper to view detailed feedback for a specific coding question
  const viewDetailedFeedback = (question: QuizQuestion) => {
    const evaluation = evaluationMap.get(question.id);
    if (evaluation) {
      setSelectedQuestionForFeedback(question);
      setCodeFeedbackDetails({
        performance: [
          "Time complexity analysis of your solution",
          "Memory usage optimization suggestions",
          evaluation.feedback || "Your solution's performance could be improved"
        ],
        bestPractices: [
          "Use descriptive variable names for better readability",
          "Add comments to explain complex logic",
          "Consider breaking down complex functions into smaller ones"
        ],
        alternatives: [
          "Consider using a different algorithm approach",
          "Try implementing with different data structures",
          "Explore recursive vs. iterative solutions"
        ],
        complexity: evaluation.complexity || "O(n) - Linear time complexity"
      });
      setShowCodeFeedbackModal(true);
    }
  };
  
  // Render the completed quiz view
  if (showResults) {
    return (
      <div className="space-y-8 py-6">
        <div className="text-center space-y-4">
          <h2 className="text-2xl font-bold">
            {isCodingContest ? 'Challenge Completed!' : 'Quiz Completed!'}
          </h2>
          <p className="text-gray-400">
            {isCodingContest
              ? `You've completed all the coding problems.`
              : `You've answered all the questions in this quiz.`
            }
          </p>
          
          <div className="flex flex-col items-center mt-8 mb-4">
            <div className="relative w-32 h-32 mb-6">
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-3xl font-bold">{score}%</div>
              </div>
              <svg className="w-full h-full" viewBox="0 0 100 100">
                <circle 
                  className="text-gray-700 stroke-current" 
                  strokeWidth="10" 
                  fill="transparent" 
                  r="40" 
                  cx="50" 
                  cy="50" 
                />
                <circle 
                  className="text-brand-purple stroke-current" 
                  strokeWidth="10" 
                  strokeLinecap="round" 
                  fill="transparent" 
                  r="40" 
                  cx="50" 
                  cy="50" 
                  strokeDasharray={`${2 * Math.PI * 40}`} 
                  strokeDashoffset={`${2 * Math.PI * 40 * (1 - score / 100)}`} 
                  transform="rotate(-90 50 50)" 
                />
              </svg>
            </div>
            
            <div className="flex gap-6 justify-center my-4">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <span>Correct: {correctCount}</span>
              </div>
              <div className="flex items-center gap-2">
                <XCircle className="h-5 w-5 text-red-500" />
                <span>Incorrect: {wrongCount}</span>
              </div>
            </div>
          </div>
        </div>
        
        <div className="flex gap-4 justify-center mt-8">
          <Button 
            onClick={() => navigate('/contests')}
            variant="outline"
          >
            Back to Contests
          </Button>
          
          {isCodingContest && (
            <Button 
              onClick={() => setShowCodeFeedbackModal(true)}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Code className="h-4 w-4 mr-2" />
              Code Feedback
            </Button>
          )}
          
          <Button 
            onClick={() => setShowLeaderboard(true)}
            className="purple-gradient"
          >
            <Trophy className="h-4 w-4 mr-2" />
            View Leaderboard
          </Button>
          
          <Button 
            onClick={() => setShowScoreModal(true)}
            variant="default"
          >
            <CheckSquare className="h-4 w-4 mr-2" />
            View Score Details
          </Button>
        </div>
        
        {/* Score Modal */}
        <Dialog open={showScoreModal} onOpenChange={setShowScoreModal}>
          <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-xl">
                {isCodingContest ? 'Challenge Results' : 'Quiz Results'}
              </DialogTitle>
              <DialogDescription>
                {isCodingContest
                  ? 'See how you performed on the coding challenge'
                  : 'See how you performed on this quiz'}
              </DialogDescription>
            </DialogHeader>
            
            <div className="py-4 space-y-6">
              {/* User Profile */}
              <div className="flex items-center gap-3 bg-gray-800/50 p-3 rounded-lg">
                <Avatar className="h-12 w-12 border-2 border-brand-purple">
                  <AvatarImage src={user?.avatarUrl} />
                  <AvatarFallback className="bg-brand-purple/20 text-brand-purple">
                    {user?.username ? user.username.substring(0, 2).toUpperCase() : "U"}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="font-medium">{user?.username || 'Anonymous'}</div>
                  <div className="text-xs text-gray-400 flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    Time: {formatTime(isCodingContest ? timeSpent : (600 - (timeRemaining || 0)))}
                  </div>
                </div>
                <div className="ml-auto text-right">
                  <div className="text-2xl font-bold text-brand-purple">{score}%</div>
                  <div className="text-xs text-gray-400">
                    {isCodingContest ? 'Challenge Score' : 'Quiz Score'}
                  </div>
                </div>
              </div>
              
              {/* Score Breakdown */}
              <div>
                <h3 className="text-sm font-medium mb-3">Score Breakdown</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-green-900/20 border border-green-900/30 rounded-lg p-3 text-center">
                    <div className="text-xl font-bold text-green-500">{correctCount}</div>
                    <div className="text-xs text-green-400">Correct</div>
                  </div>
                  <div className="bg-red-900/20 border border-red-900/30 rounded-lg p-3 text-center">
                    <div className="text-xl font-bold text-red-500">{wrongCount}</div>
                    <div className="text-xs text-red-400">Incorrect</div>
                  </div>
                </div>
              </div>
              
              {/* Question Summary */}
              <div>
                <h3 className="text-sm font-medium mb-3">{itemLabel} Summary</h3>
                <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2">
                  {questions.map((question, idx) => {
                    const isAnswered = !!answers[question.id];
                    const isCorrect = 
                      question.type === 'multiple-choice' 
                        ? answers[question.id] === question.correctAnswer 
                        : question.type === 'coding'
                          ? evaluationMap?.get(question.id)?.passed || false
                          : false;
                    
                    return (
                      <div 
                        key={question.id} 
                        className={cn(
                          "flex items-start gap-3 p-2 rounded-md",
                          isAnswered && (isCorrect ? "bg-green-900/20" : "bg-red-900/20")
                        )}
                      >
                        <div className="flex-shrink-0 mt-1">
                          {!isAnswered ? (
                            <Circle className="h-4 w-4 text-gray-500" />
                          ) : isCorrect ? (
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500" />
                          )}
                        </div>
                        <div className="flex-grow">
                          <div className="text-sm font-medium">
                            {itemLabel} {idx + 1}
                          </div>
                          <p className="text-sm mt-1 text-gray-300 line-clamp-1">{question.question}</p>
                        </div>
                        
                        {isCodingContest && question.type === 'coding' && evaluationMap?.get(question.id) && (
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="ml-auto text-xs px-2 h-7"
                            onClick={() => viewDetailedFeedback(question)}
                          >
                            <Code className="h-3 w-3 mr-1" />
                            Feedback
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            
            <DialogFooter>
              <Button 
                onClick={() => {
                  setShowScoreModal(false);
                  setShowLeaderboard(true);
                }}
                className="purple-gradient"
              >
                <Trophy className="h-4 w-4 mr-2" />
                View Leaderboard
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        
        {/* Leaderboard Modal */}
        {showLeaderboard && (
          <Dialog open={showLeaderboard} onOpenChange={setShowLeaderboard}>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>
                  {isCodingContest ? 'Challenge Leaderboard' : 'Quiz Leaderboard'}
                </DialogTitle>
                <DialogDescription>
                  See how you rank against other participants
                </DialogDescription>
              </DialogHeader>
              
              <QuizLeaderboard contestId={contest.id} />
              
              <DialogFooter>
                <Button onClick={() => setShowLeaderboard(false)}>Close</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
        
        {/* Code Feedback Modal */}
        <Dialog open={showCodeFeedbackModal} onOpenChange={setShowCodeFeedbackModal}>
          <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-xl flex items-center gap-2">
                <Code className="h-5 w-5 text-brand-purple" />
                Code Analysis & Improvement Suggestions
              </DialogTitle>
              <DialogDescription>
                Detailed feedback on your coding solution with suggestions for improvement
              </DialogDescription>
            </DialogHeader>
            
            <div className="py-4 space-y-6">
              {selectedQuestionForFeedback && (
                <>
                  <div className="bg-gray-800/50 p-4 rounded-lg">
                    <h3 className="font-medium mb-1">Problem: {selectedQuestionForFeedback.question}</h3>
                    <div className="text-sm text-gray-400">
                      {(selectedQuestionForFeedback as any)?.description || selectedQuestionForFeedback.question}
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div className="space-y-3">
                        <h3 className="font-medium flex items-center gap-2">
                          <Zap className="h-4 w-4 text-yellow-500" />
                          Performance Analysis
                        </h3>
                        <div className="bg-gray-800/30 p-3 rounded-lg border border-gray-700">
                          <div className="text-sm space-y-2">
                            {codeFeedbackDetails?.complexity && (
                              <div className="flex items-start gap-2 pb-2 border-b border-gray-700">
                                <BarChart3 className="h-4 w-4 text-green-500 mt-0.5" />
                                <div>
                                  <div className="font-medium">Time Complexity:</div>
                                  <div className="text-gray-300">{codeFeedbackDetails.complexity}</div>
                                </div>
                              </div>
                            )}
                            {codeFeedbackDetails?.performance.map((item, idx) => (
                              <div key={idx} className="flex items-start gap-2">
                                <ArrowRight className="h-3 w-3 text-gray-400 mt-1" />
                                <span>{item}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                      
                      <div className="space-y-3">
                        <h3 className="font-medium flex items-center gap-2">
                          <Lightbulb className="h-4 w-4 text-amber-500" />
                          Best Practices
                        </h3>
                        <div className="bg-gray-800/30 p-3 rounded-lg border border-gray-700">
                          <div className="text-sm space-y-2">
                            {codeFeedbackDetails?.bestPractices.map((item, idx) => (
                              <div key={idx} className="flex items-start gap-2">
                                <ArrowRight className="h-3 w-3 text-gray-400 mt-1" />
                                <span>{item}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="space-y-3">
                        <h3 className="font-medium flex items-center gap-2">
                          <ScrollText className="h-4 w-4 text-blue-500" />
                          Alternative Approaches
                        </h3>
                        <div className="bg-gray-800/30 p-3 rounded-lg border border-gray-700">
                          <div className="text-sm space-y-2">
                            {codeFeedbackDetails?.alternatives.map((item, idx) => (
                              <div key={idx} className="flex items-start gap-2">
                                <ArrowRight className="h-3 w-3 text-gray-400 mt-1" />
                                <span>{item}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                      
                      <div className="space-y-3">
                        <h3 className="font-medium flex items-center gap-2">
                          <Code className="h-4 w-4 text-purple-500" />
                          Example Optimized Solution
                        </h3>
                        <div className="bg-gray-800/30 p-3 rounded-lg border border-gray-700">
                          <pre className="text-xs text-gray-300 whitespace-pre-wrap overflow-x-auto">
                            {(selectedQuestionForFeedback as any)?.solution || "// Sample solution will be available after the contest ends"}
                          </pre>
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
            
            <DialogFooter className="flex-col sm:flex-row space-y-2 sm:space-y-0 gap-2">
              <Button variant="outline" onClick={() => setShowCodeFeedbackModal(false)}>
                Close
              </Button>
              <Button 
                className="purple-gradient"
                onClick={() => {
                  setShowCodeFeedbackModal(false);
                  setShowScoreModal(true);
                }}
              >
                <CheckSquare className="h-4 w-4 mr-2" />
                View Score Details
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }
  
  // Show loading state when questions are being loaded
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-purple mb-4"></div>
        <p className="text-gray-400">Loading {isCodingContest ? 'challenge' : 'quiz'}...</p>
      </div>
    );
  }
  
  // Show error state if questions loaded but there are none
  if (!loading && questions.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-red-400">Failed to load questions. Please try again.</p>
        <Button 
          variant="outline" 
          onClick={onClose}
          className="mt-4"
        >
          Back to Contest
        </Button>
      </div>
    );
  }
  
  // If we have questions but currentQuestion is undefined (index issue),
  // reset to the first question
  if (questions.length > 0 && !currentQuestion) {
    setCurrentQuestionIndex(0);
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-purple mb-4"></div>
        <p className="text-gray-400">Loading question...</p>
      </div>
    );
  }
  
  // Render quiz interface
  return (
    <div className="flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold">{contest.title}</h2>
          <p className="text-gray-400 text-sm">
            {isCodingContest 
              ? "Solve coding problems to complete this challenge" 
              : "Answer all questions to complete this quiz"
            }
          </p>
        </div>
        <div className="flex items-center gap-4">
          {/* Show timer only for quiz contests, show elapsed time for coding contests */}
          {isCodingContest ? (
            <div className="flex items-center gap-2 text-gray-300">
              <Clock className="h-4 w-4" />
              <span>Time: {formatTime(timeSpent)}</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-gray-300">
              <Clock className="h-4 w-4" />
              <span>Time: {formatTime(timeRemaining || 0)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Only show progress bar if questions are loaded */}
      {questions.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-400">
              {itemLabel} {currentQuestionIndex + 1} of {questions.length}
            </span>
            <span className="text-sm text-gray-400">
              Progress: {Math.round(((currentQuestionIndex + 1) / questions.length) * 100)}%
            </span>
          </div>
          <Progress value={((currentQuestionIndex + 1) / questions.length) * 100} />
        </div>
      )}
      
      {/* Question */}
      {currentQuestion ? (
        currentQuestion.type === 'coding' ? (
          // LeetCode style coding interface with split panes
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {/* Left pane: Question description */}
            <div className="border border-gray-700 rounded-md bg-gray-900/40 overflow-auto max-h-[70vh]">
              <Tabs defaultValue="question" value={activeTab} onValueChange={setActiveTab} className="w-full">
                <div className="p-4 border-b border-gray-700">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="question">Question</TabsTrigger>
                    <TabsTrigger value="results">Results</TabsTrigger>
                  </TabsList>
                </div>
                
                <TabsContent value="question" className="p-4 focus:outline-none">
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg font-bold flex items-center gap-2 mb-2">
                        <Code className="h-5 w-5 text-brand-purple" />
                        <span>Problem {currentQuestionIndex + 1}: {currentQuestion.question}</span>
                      </h3>
                      
                      <div className="inline-flex items-center px-2 py-1 rounded text-xs font-medium 
                        bg-opacity-20 mb-3
                        ${currentQuestion.difficulty === 'easy' 
                          ? 'bg-green-500 text-green-500' 
                          : currentQuestion.difficulty === 'medium'
                          ? 'bg-yellow-500 text-yellow-500'
                          : 'bg-red-500 text-red-500'
                        }">
                        {currentQuestion.difficulty?.toUpperCase() || 'MEDIUM'}
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <h4 className="text-sm font-semibold text-gray-400">Description:</h4>
                      <p className="text-sm text-gray-300 whitespace-pre-line">{currentQuestion.question}</p>
                    </div>
                    
                    {currentQuestion.testCases && currentQuestion.testCases.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-sm font-semibold text-gray-400">Example Test Cases:</h4>
                        <div className="space-y-3">
                          {currentQuestion.testCases.map((testCase, idx) => (
                            <div key={idx} className="bg-gray-800 rounded-md p-3 text-sm">
                              <div>
                                <span className="font-mono text-gray-400">Input:</span> 
                                <pre className="font-mono text-gray-200 mt-1 p-2 bg-gray-900 rounded overflow-x-auto">
                                  {testCase.input || "(no input required)"}
                                </pre>
                              </div>
                              <div className="mt-2">
                                <span className="font-mono text-gray-400">Expected Output:</span>
                                <pre className="font-mono text-gray-200 mt-1 p-2 bg-gray-900 rounded overflow-x-auto">
                                  {testCase.expectedOutput}
                                </pre>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </TabsContent>
                
                <TabsContent value="results" className="p-4 focus:outline-none">
                  {!codeEvaluation ? (
                    <div className="text-center py-8">
                      <p className="text-gray-400">Run your code to see results</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex items-center">
                        {codeEvaluation.correct ? (
                          <div className="flex items-center text-green-500">
                            <CheckCircle className="h-5 w-5 mr-2" />
                            <span className="font-medium">All tests passed!</span>
                          </div>
                        ) : (
                          <div className="flex items-center text-red-500">
                            <XCircle className="h-5 w-5 mr-2" />
                            <span className="font-medium">Some tests failed</span>
                          </div>
                        )}
                      </div>
                      
                      <div className="rounded-md border border-gray-700 overflow-hidden">
                        <div className="bg-gray-800 p-3 border-b border-gray-700">
                          <h3 className="font-medium">Evaluation Results</h3>
                        </div>
                        <div className="p-4 space-y-3">
                          <div>
                            <p className="text-sm text-gray-400 mb-1">Score:</p>
                            <div className="flex items-center">
                              <div className="w-full bg-gray-700 rounded-full h-2 mr-2">
                                <div
                                  className={`h-2 rounded-full ${
                                    codeEvaluation.score >= 80 
                                      ? 'bg-green-500' 
                                      : codeEvaluation.score >= 50 
                                      ? 'bg-yellow-500' 
                                      : 'bg-red-500'
                                  }`}
                                  style={{ width: `${codeEvaluation.score}%` }}
                                ></div>
                              </div>
                              <span className="text-sm font-medium">{codeEvaluation.score}/100</span>
                            </div>
                          </div>
                          
                          {codeEvaluation.criteriaScores && (
                            <div className="space-y-2">
                              <div className="flex justify-between items-center">
                                <span className="text-sm">Correctness</span>
                                <span className="text-sm">{codeEvaluation.criteriaScores.correctness}/50</span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span className="text-sm">Efficiency</span>
                                <span className="text-sm">{codeEvaluation.criteriaScores.efficiency}/25</span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span className="text-sm">Code Quality</span>
                                <span className="text-sm">{codeEvaluation.criteriaScores.codeQuality}/25</span>
                              </div>
                            </div>
                          )}
                          
                          <div className="mt-4">
                            <p className="text-sm text-gray-400 mb-1">Feedback:</p>
                            <p className="text-sm p-3 bg-gray-800 rounded-md">
                              {codeEvaluation.feedback}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </div>
            
            {/* Right pane: Code editor */}
            <div>
              <CodeEditor
                value={codingAnswer}
                onChange={handleCodingAnswerChange}
                language={currentQuestion.language?.toLowerCase() || 'javascript'}
                height="70vh"
                onRunCode={handleRunCode}
                testCases={currentQuestion.testCases}
                problemTitle={currentQuestion.question}
              />
            </div>
          </div>
        ) : (
          // Multiple choice question interface
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-start gap-2">
                <FileQuestion className="h-5 w-5 text-brand-purple shrink-0 mt-0.5" />
                <span>
                  Question {currentQuestionIndex + 1}: {currentQuestion.question}
                </span>
              </CardTitle>
            </CardHeader>
            
            <CardContent>
              <RadioGroup
                value={answers[currentQuestion.id] || ''}
                onValueChange={(value) => handleAnswerSelect(currentQuestion.id, value)}
                className="space-y-3"
              >
                {currentQuestion.options?.map((option, index) => {
                  const optionValue = String.fromCharCode(65 + index); // 'A', 'B', 'C', 'D'
                  const isSelected = answers[currentQuestion.id] === optionValue;
                  const isAnswered = currentQuestion.id in answeredQuestions;
                  const isCorrect = currentQuestion.correctAnswer === optionValue;
                  const isSelectedAndCorrect = isSelected && isCorrect;
                  const isSelectedAndIncorrect = isSelected && !isCorrect;
                  
                  let optionClass = "flex items-center space-x-2 p-3 rounded-md transition-colors";
                  
                  // Add visual feedback for answered questions
                  if (feedbackVisible && isAnswered) {
                    if (isSelectedAndCorrect) {
                      optionClass += " bg-green-500/20 border border-green-500";
                    } else if (isSelectedAndIncorrect) {
                      optionClass += " bg-red-500/20 border border-red-500";
                    } else if (isCorrect) {
                      optionClass += " border border-green-500/50";
                    } else {
                      optionClass += " hover:bg-gray-800/50";
                    }
                  } else {
                    optionClass += isSelected 
                      ? " bg-brand-purple/20 border border-brand-purple" 
                      : " hover:bg-gray-800/50 border border-gray-700";
                  }
                  
                  return (
                    <div key={index} className={optionClass}>
                      <RadioGroupItem value={optionValue} id={`option-${index}`} disabled={feedbackVisible && isAnswered} />
                      <Label 
                        htmlFor={`option-${index}`} 
                        className="cursor-pointer flex items-center w-full"
                      >
                        <span className={`flex items-center justify-center h-6 w-6 text-xs font-medium border rounded-full mr-3 ${
                          feedbackVisible && isAnswered && isCorrect 
                            ? "border-green-500 text-green-500" 
                            : "border-gray-600"
                        }`}>
                          {optionValue}
                        </span>
                        {option}
                      </Label>
                      
                      {feedbackVisible && isAnswered && (
                        <>
                          {isSelectedAndCorrect && (
                            <CheckCircle className="h-5 w-5 text-green-500 ml-auto" />
                          )}
                          {isSelectedAndIncorrect && (
                            <XCircle className="h-5 w-5 text-red-500 ml-auto" />
                          )}
                          {!isSelected && isCorrect && (
                            <CheckCircle className="h-5 w-5 text-green-500/50 ml-auto" />
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </RadioGroup>
              
              {/* Show explanation if question is answered */}
              {feedbackVisible && showExplanation && currentQuestion.explanation && (
                <div className={`mt-4 p-4 rounded-md ${
                  answeredQuestions[currentQuestion.id] 
                    ? "bg-green-500/20 border border-green-500" 
                    : "bg-amber-500/20 border border-amber-500"
                }`}>
                  <div className="flex items-start gap-2">
                    {answeredQuestions[currentQuestion.id] 
                      ? <CheckCircle className="h-5 w-5 text-green-500 shrink-0 mt-0.5" /> 
                      : <AlertCircle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                    }
                    <div>
                      <h4 className="font-medium mb-1">
                        {answeredQuestions[currentQuestion.id] 
                          ? "Correct!" 
                          : "Explanation:"}
                      </h4>
                      <p className="text-gray-200">{currentQuestion.explanation}</p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
            
            <CardFooter className="flex justify-between">
              <Button 
                variant="outline" 
                onClick={handlePrevQuestion} 
                disabled={currentQuestionIndex === 0 || !currentQuestion}
              >
                Previous
              </Button>
              
              <div>
                {/* Show Continue button after answering */}
                {canContinue ? (
                  <Button 
                    onClick={handleNextQuestion} 
                    disabled={currentQuestionIndex === questions.length - 1}
                    className="ml-auto"
                  >
                    {isLastQuestion ? 'Finish' : 'Continue'}
                  </Button>
                ) : (
                  <Button 
                    className="purple-gradient"
                    onClick={handleNextQuestion}
                    disabled={
                      !currentQuestion || 
                      (currentQuestion ? !answers[currentQuestion.id] : true) || 
                      (feedbackVisible && currentQuestion ? !(currentQuestion.id in answeredQuestions) : true)
                    }
                  >
                    Next
                  </Button>
                )}
              </div>
            </CardFooter>
          </Card>
        )
      ) : (
        <div className="text-center py-12">
          <p className="text-red-400">Failed to load questions. Please try again.</p>
          <Button 
            variant="outline" 
            onClick={onClose}
            className="mt-4"
          >
            Back to Contest
          </Button>
        </div>
      )}
      
      {/* Navigation */}
      <div className="flex justify-between items-center mt-4">
        <Button
          variant="outline"
          onClick={handlePrevQuestion}
          disabled={currentQuestionIndex === 0 || !currentQuestion}
        >
          Previous
        </Button>
        
        <div className="flex items-center gap-2">
          {!isLastQuestion ? (
            <>
              {feedbackVisible && currentQuestion && (currentQuestion.id in answeredQuestions) ? (
                <Button 
                  className="purple-gradient"
                  onClick={() => {
                    setFeedbackVisible(false);
                    handleNextQuestion();
                  }}
                >
                  Continue
                </Button>
              ) : (
                <Button 
                  className="purple-gradient"
                  onClick={handleNextQuestion}
                  disabled={
                    !currentQuestion || 
                    (currentQuestion ? !answers[currentQuestion.id] : true) || 
                    (feedbackVisible && currentQuestion ? !(currentQuestion.id in answeredQuestions) : true)
                  }
                >
                  Next
                </Button>
              )}
            </>
          ) : (
            <Button
              className="purple-gradient"
              onClick={handleSubmitQuiz}
              disabled={submitting}
            >
              {submitting ? 'Submitting...' : 'Submit Quiz'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export default QuizInterface; 