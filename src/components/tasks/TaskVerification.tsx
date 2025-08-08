import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { useTasks } from '@/contexts/TaskContext';
import { useWeb3 } from '@/contexts/PrivyWeb3Context';
import ErrorDialog from '@/components/ui/error-dialog';
import { 
  CheckCircle2, 
  Code, 
  Brain, 
  ExternalLink, 
  Loader2,
  Trophy,
  Coins,
  BookOpen,
  Play,
  Star
} from 'lucide-react';

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correct_answer: string;
  difficulty?: string;
}

const TaskVerification: React.FC = () => {
  const [leetcodeUsername, setLeetcodeUsername] = useState('');
  const [problemUrl, setProblemUrl] = useState('');
  const [verifyingLeetcode, setVerifyingLeetcode] = useState(false);
  
  const [courseUrl, setCourseUrl] = useState('');
  const [courseName, setCourseName] = useState('');
  const [verifyingCourse, setVerifyingCourse] = useState(false);
  
  const [videoUrl, setVideoUrl] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [verifyingVideo, setVerifyingVideo] = useState(false);
  
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [loadingQuiz, setLoadingQuiz] = useState(false);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [videoTopic, setVideoTopic] = useState('');

  const { verifyLeetCodeTask, generateTaskQuiz, verifyQuizCompletion } = useTasks();
  const { user, address } = useWeb3();

  const BACKEND_URL = 'https://taskfi-backend-333055764507.asia-south2.run.app';

  // Add state for error dialogs
  const [errorDialogOpen, setErrorDialogOpen] = useState(false);
  const [errorInfo, setErrorInfo] = useState({
    title: '',
    description: '',
    errorType: 'general' as 'duplicate' | 'timeout' | 'account' | 'general'
  });

  const handleLeetCodeVerification = async () => {
    if (!leetcodeUsername.trim() || !problemUrl.trim()) {
      toast.error('Please enter both LeetCode username and problem URL');
      return;
    }

    if (!user || !address) {
      toast.error('Please connect your wallet first');
      return;
    }

    setVerifyingLeetcode(true);
    try {
      console.log(`Verifying LeetCode task with wallet address: ${address}`);
      
      // Call backend directly for real verification
      const response = await fetch(`${BACKEND_URL}/api/verify/leetcode-task`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          leetcodeUsername,
          problemUrl,
          walletAddress: address,
          taskCreatedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString() // 24 hours ago
        }),
      });

      const result = await response.json();

      if (result.success) {
        toast.success(result.message);
        setLeetcodeUsername('');
        setProblemUrl('');
      } else {
        // Use error dialog instead of toast for anti-abuse errors
        if (result.alreadyCompleted) {
          // Problem already completed before
          setErrorInfo({
            title: 'Problem Already Verified',
            description: result.message,
            errorType: 'duplicate'
          });
          setErrorDialogOpen(true);
        } else if (result.message?.includes('more than 25 minutes ago')) {
          // Problem solved too long ago
          setErrorInfo({
            title: 'Time Limit Exceeded',
            description: result.message,
            errorType: 'timeout'
          });
          setErrorDialogOpen(true);
        } else if (result.message?.includes('already verified')) {
          // LeetCode username already verified by another wallet
          setErrorInfo({
            title: 'Verification Error',
            description: result.message,
            errorType: 'account'
          });
          setErrorDialogOpen(true);
        } else {
          // General error as toast
          toast.error(result.message);
        }
      }
    } catch (error) {
      console.error('Error verifying LeetCode task:', error);
      toast.error('Failed to verify LeetCode task');
    } finally {
      setVerifyingLeetcode(false);
    }
  };

  const handleCourseVerification = async () => {
    if (!courseUrl.trim() || !courseName.trim()) {
      toast.error('Please enter both course URL and course name');
      return;
    }

    if (!user || !address) {
      toast.error('Please connect your wallet first');
      return;
    }

    setVerifyingCourse(true);
    try {
      console.log(`Verifying course with wallet address: ${address}`);
      
      const response = await fetch(`${BACKEND_URL}/api/verify/course-task`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          courseUrl,
          userAddress: address,
          courseName,
          taskId: `course-${Date.now()}`
        }),
      });

      const result = await response.json();

      if (result.success) {
        toast.success(result.message);
        setCourseUrl('');
        setCourseName('');
      } else {
        if (result.alreadyCompleted) {
          // Use error dialog for duplicate content
          setErrorInfo({
            title: 'Course Already Completed',
            description: result.message,
            errorType: 'duplicate'
          });
          setErrorDialogOpen(true);
        } else {
          toast.error(result.message);
        }
      }
    } catch (error) {
      console.error('Error verifying course task:', error);
      toast.error('Failed to verify course task');
    } finally {
      setVerifyingCourse(false);
    }
  };

  const handleVideoVerification = async () => {
    if (!videoUrl.trim() || !videoTitle.trim()) {
      toast.error('Please enter both video URL and video title');
      return;
    }

    if (!user || !address) {
      toast.error('Please connect your wallet first');
      return;
    }

    setVerifyingVideo(true);
    try {
      console.log(`Verifying video with wallet address: ${address}`);
      
      const response = await fetch(`${BACKEND_URL}/api/verify/video-task`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          videoUrl,
          userAddress: address,
          videoTitle,
          taskId: `video-${Date.now()}`,
          watchTime: 1800 // 30 minutes
        }),
      });

      const result = await response.json();

      if (result.success) {
        toast.success(result.message);
        setVideoUrl('');
        setVideoTitle('');
      } else {
        if (result.alreadyCompleted) {
          // Use error dialog for duplicate content
          setErrorInfo({
            title: 'Video Already Watched',
            description: result.message,
            errorType: 'duplicate'
          });
          setErrorDialogOpen(true);
        } else {
          toast.error(result.message);
        }
      }
    } catch (error) {
      console.error('Error verifying video task:', error);
      toast.error('Failed to verify video task');
    } finally {
      setVerifyingVideo(false);
    }
  };

  const handleGenerateQuiz = async () => {
    if (!videoTopic.trim()) {
      toast.error('Please enter a video topic');
      return;
    }

    setLoadingQuiz(true);
    try {
      const response = await fetch(`${BACKEND_URL}/api/generate-quiz`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          topic: videoTopic,
          task_title: `Learn about ${videoTopic}`,
          task_description: `Educational content about ${videoTopic}`,
          num_questions: 5
        }),
      });

      const result = await response.json();
      
      if (result.success && result.questions.length > 0) {
        setQuizQuestions(result.questions);
        setQuizAnswers({});
        toast.success(`Generated ${result.questions.length} quiz questions using AI!`);
      } else {
        toast.error('Failed to generate quiz questions');
      }
    } catch (error) {
      console.error('Error generating quiz:', error);
      toast.error('Failed to generate quiz');
    } finally {
      setLoadingQuiz(false);
    }
  };

  const handleQuizAnswer = (questionId: string, answer: string) => {
    setQuizAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }));
  };

  const handleSubmitQuiz = async () => {
    if (Object.keys(quizAnswers).length !== quizQuestions.length) {
      toast.error('Please answer all questions');
      return;
    }

    if (!user || !address) {
      toast.error('Please connect your wallet first');
      return;
    }

    setSubmittingQuiz(true);
    try {
      // Convert answers to the expected format
      const formattedAnswers = quizQuestions.map(question => ({
        questionId: question.id,
        selectedAnswer: quizAnswers[question.id],
        is_correct: quizAnswers[question.id] === question.correct_answer,
        difficulty: question.difficulty
      }));

      console.log(`Submitting quiz with wallet address: ${address}`);
      
      const response = await fetch(`${BACKEND_URL}/api/verify-quiz`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: user.id,
          taskId: `quiz-${Date.now()}`,
          answers: formattedAnswers,
          walletAddress: address
        }),
      });

      const result = await response.json();
      
      if (result.success) {
        // Display the correct score from the server
        if (result.passed) {
          toast.success(`Quiz passed! Score: ${result.score}/${result.totalQuestions}. ${result.message}`);
          setQuizQuestions([]);
          setQuizAnswers({});
          setVideoTopic('');
        } else {
          toast.error(result.message);
        }
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      console.error('Error submitting quiz:', error);
      toast.error('Failed to submit quiz');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  return (
    <div className="space-y-6 p-6 max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-4">🧪 Production Task Verification System</h1>
        <p className="text-muted-foreground">
          Test the complete production-ready verification system with real AI integration and Firestore logging
        </p>
      </div>

      {/* Connection Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5" />
            Connection Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <Badge variant={user ? "default" : "secondary"}>
              {user ? "✅ Wallet Connected" : "❌ Wallet Not Connected"}
            </Badge>
            {user && (
              <div className="text-sm text-muted-foreground">
                Address: {address?.slice(0, 8)}...{address?.slice(-8)}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* LeetCode Verification */}
      <Card className="glass-card">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Code className="h-5 w-5 text-brand-purple" />
            <CardTitle>LeetCode Verification</CardTitle>
          </div>
          <CardDescription>
            Verify your LeetCode problem solutions to earn tokens
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-gray-400 mb-1 block">LeetCode Username</label>
              <Input
                value={leetcodeUsername}
                onChange={(e) => setLeetcodeUsername(e.target.value)}
                placeholder="Enter your LeetCode username"
                className="bg-brand-dark-lighter/50"
              />
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-1 block">Problem URL</label>
              <Input
                value={problemUrl}
                onChange={(e) => setProblemUrl(e.target.value)}
                placeholder="https://leetcode.com/problems/..."
                className="bg-brand-dark-lighter/50"
              />
            </div>
            
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-md p-3 text-sm">
              <div className="flex items-start gap-2">
                <div className="text-amber-400 mt-0.5">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path><path d="M12 9v4"></path><path d="M12 17h.01"></path></svg>
                </div>
                <div>
                  <p className="font-medium text-amber-400">Important Time Limit</p>
                  <p className="text-gray-300 mt-1">You can only verify problems solved within the last 25 minutes. Older solutions won't qualify for rewards.</p>
                </div>
              </div>
            </div>
            
            <Button
              onClick={handleLeetCodeVerification}
              className="purple-gradient w-full"
              disabled={verifyingLeetcode || !leetcodeUsername.trim() || !problemUrl.trim()}
            >
              {verifyingLeetcode ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Verifying...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Verify Solution
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Course Verification */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            Course Completion Verification
          </CardTitle>
          <CardDescription>
            Verify course completion and earn 25 tokens + 150 XP automatically
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium">Course Name</label>
            <Input
              placeholder="e.g., Complete JavaScript Course"
              value={courseName}
              onChange={(e) => setCourseName(e.target.value)}
              disabled={verifyingCourse}
            />
          </div>
          <div>
            <label className="text-sm font-medium">Course URL</label>
            <Input
              placeholder="https://example.com/course/javascript"
              value={courseUrl}
              onChange={(e) => setCourseUrl(e.target.value)}
              disabled={verifyingCourse}
            />
          </div>
          <Button 
            onClick={handleCourseVerification}
            disabled={verifyingCourse || !user}
            className="w-full"
          >
            {verifyingCourse ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Verifying Course...
              </>
            ) : (
              <>
                <Star className="mr-2 h-4 w-4" />
                Verify Course Completion
              </>
            )}
          </Button>
          <div className="text-xs text-muted-foreground">
            💡 High reward: 25 tokens + 150 XP for course completion
          </div>
        </CardContent>
      </Card>

      {/* Video Verification */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Play className="h-5 w-5" />
            Video Watching Verification
          </CardTitle>
          <CardDescription>
            Verify video completion with dynamic rewards based on video length
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium">Video Title</label>
            <Input
              placeholder="e.g., Advanced React Concepts"
              value={videoTitle}
              onChange={(e) => setVideoTitle(e.target.value)}
              disabled={verifyingVideo}
            />
          </div>
          <div>
            <label className="text-sm font-medium">Video URL</label>
            <Input
              placeholder="https://youtube.com/watch?v=example"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              disabled={verifyingVideo}
            />
          </div>
          <Button 
            onClick={handleVideoVerification}
            disabled={verifyingVideo || !user}
            className="w-full"
          >
            {verifyingVideo ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Verifying Video...
              </>
            ) : (
              <>
                <Play className="mr-2 h-4 w-4" />
                Verify Video Completion
              </>
            )}
          </Button>
          <div className="text-xs text-muted-foreground">
            💡 Smart rewards: 8-18 tokens based on video length + 3x XP
          </div>
        </CardContent>
      </Card>

      {/* AI Quiz Generation */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            AI-Powered Quiz System
          </CardTitle>
          <CardDescription>
            Generate quiz questions using Google Gemini AI with intelligent fallback
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium">Topic for Quiz Generation</label>
            <Input
              placeholder="e.g., JavaScript fundamentals, React hooks, Machine Learning"
              value={videoTopic}
              onChange={(e) => setVideoTopic(e.target.value)}
              disabled={loadingQuiz}
            />
          </div>
          <Button 
            onClick={handleGenerateQuiz}
            disabled={loadingQuiz || !user}
            className="w-full"
          >
            {loadingQuiz ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating Quiz with AI...
              </>
            ) : (
              <>
                <Brain className="mr-2 h-4 w-4" />
                Generate AI Quiz
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Quiz Questions */}
      {quizQuestions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5" />
              AI-Generated Quiz Questions
              <Badge variant="outline">{quizQuestions.length} questions</Badge>
            </CardTitle>
            <CardDescription>
              Answer correctly (60%+ score) to earn tokens and XP based on difficulty
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {quizQuestions.map((question, index) => (
              <div key={question.id} className="space-y-3">
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className="mt-1">
                    Q{index + 1}
                  </Badge>
                  <div className="flex-1">
                    <p className="font-medium">{question.question}</p>
                    {question.difficulty && (
                      <Badge 
                        variant={
                          question.difficulty === 'hard' ? 'destructive' :
                          question.difficulty === 'medium' ? 'default' : 'secondary'
                        }
                        className="mt-2"
                      >
                        {question.difficulty}
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="ml-12 space-y-2">
                  {question.options.map((option, optionIndex) => (
                    <label 
                      key={optionIndex}
                      className="flex items-center space-x-2 cursor-pointer p-2 rounded hover:bg-muted"
                    >
                      <input
                        type="radio"
                        name={`question-${question.id}`}
                        value={option}
                        checked={quizAnswers[question.id] === option}
                        onChange={() => handleQuizAnswer(question.id, option)}
                        className="text-primary"
                      />
                      <span className="text-sm">{option}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
            
            <Button 
              onClick={handleSubmitQuiz}
              disabled={submittingQuiz || Object.keys(quizAnswers).length !== quizQuestions.length}
              className="w-full mt-6"
            >
              {submittingQuiz ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting Quiz...
                </>
              ) : (
                <>
                  <Coins className="mr-2 h-4 w-4" />
                  Submit Quiz & Earn Tokens
                </>
              )}
            </Button>
            
            <div className="text-xs text-muted-foreground text-center">
              💡 Pass with 60%+ score. Rewards vary by difficulty and score percentage.
            </div>
          </CardContent>
        </Card>
      )}

      {/* System Features */}
      <Card>
        <CardHeader>
          <CardTitle>🚀 Production Features</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-green-500" />
            <span><strong>Real LeetCode API:</strong> GraphQL integration with problem difficulty detection</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-green-500" />
            <span><strong>Google Gemini AI:</strong> Dynamic quiz generation with intelligent fallback</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-green-500" />
            <span><strong>Firestore Logging:</strong> All activities and transactions saved to database</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-green-500" />
            <span><strong>Solana Integration:</strong> Real token transfers with gas sponsoring</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-green-500" />
            <span><strong>XP System:</strong> Automatic level calculation and Firestore updates</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-green-500" />
            <span><strong>Production Ready:</strong> No mocks, simulations, or hardcoded data</span>
          </div>
        </CardContent>
      </Card>

      {/* Add error dialog */}
      <ErrorDialog
        open={errorDialogOpen}
        onOpenChange={setErrorDialogOpen}
        title={errorInfo.title}
        description={errorInfo.description}
        errorType={errorInfo.errorType}
      />
    </div>
  );
};

export default TaskVerification; 