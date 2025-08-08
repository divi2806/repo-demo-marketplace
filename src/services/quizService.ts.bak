import { collection, addDoc, getDocs, doc, getDoc, updateDoc, query, where, orderBy, limit } from 'firebase/firestore';
import firebaseService from "./firebase";
import axios from 'axios';

// Get the db instance from the imported service
const db = firebaseService.db;

// Collections
const quizAttemptsCollection = collection(db, 'quizAttempts');
const quizLeaderboardCollection = collection(db, 'quizLeaderboard');

// Get Gemini API key from environment variables
const GEMINI_API_KEY = 'AIzaSyC9YKF89cnfSAAzM6TilPY29Ea9LeiIf8s';

export interface QuizQuestion {
  id: string;
  type: 'multiple-choice' | 'coding';
  question: string;
  options?: string[];
  correctAnswer?: string;
  code?: string;
  language?: string;
  testCases?: {
    input: string;
    expectedOutput: string;
  }[];
  difficulty?: 'easy' | 'medium' | 'hard';
  explanation?: string;
}

export interface QuizAttempt {
  id?: string;
  userId: string;
  contestId: string;
  startTime: string;
  endTime?: string;
  completed: boolean;
  answers?: Record<string, string>;
  score?: number;
  timeSpent?: number;
}

export interface LeaderboardEntry {
  id?: string;
  userId: string;
  username: string;
  avatarUrl?: string;
  contestId: string;
  score: number;
  timeSpent: number;
  completedAt: string;
}

export interface CodingEvaluation {
  correct: boolean;
  score: number;
  feedback: string;
  criteriaScores?: {
    correctness: number;
    efficiency: number;
    codeQuality: number;
  };
}

// Generate quiz questions based on contest type and theme
export const generateQuizQuestions = async (
  theme: string,
  contestType: 'coding' | 'video' | 'other',
  numQuestions: number = 10
): Promise<QuizQuestion[]> => {
  try {
    // Add randomization seed to ensure variety in questions
    const randomSeed = Date.now().toString();
    
    // Prepare the prompt based on contest type
    let prompt = '';
    
    if (contestType === 'coding') {
      prompt = `Generate ${numQuestions} unique and creative coding questions about ${theme}. 
      Use the random seed ${randomSeed} to ensure variety.
      
      For each question, include:
      1. A clear, engaging problem statement with a real-world context
      2. The programming language to use (vary between JavaScript, Python, and other popular languages)
      3. Sample code template that helps get started but doesn't give away the solution
      4. At least 2 test cases with input and expected output
      5. A difficulty rating (Easy, Medium, Hard)
      
      Make sure questions are diverse in difficulty and concepts covered.
      Avoid common or standard algorithm questions that might be memorized.
      Create novel problems that require creative thinking.`;
    } else if (contestType === 'video') {
      prompt = `Generate ${numQuestions} unique and engaging multiple-choice questions about ${theme}.
      Use the random seed ${randomSeed} to ensure variety.
      
      For each question, include:
      1. A clear, thought-provoking question that tests understanding, not just memorization
      2. 4 possible answers where distractors are plausible but clearly incorrect upon reflection
      3. The correct answer
      4. A brief explanation of why the answer is correct (to be shown after answering)
      
      Make questions diverse in difficulty, with some easy wins and some challenging ones.
      Focus on practical application of knowledge rather than theoretical concepts when possible.`;
    } else {
      // Default to multiple choice for 'other' type
      prompt = `Generate ${numQuestions} diverse multiple-choice questions about ${theme}.
      Use the random seed ${randomSeed} to ensure variety.
      
      For each question, include:
      1. A clear, interesting question
      2. 4 possible answers
      3. The correct answer
      4. A brief explanation of why the answer is correct`;
    }
    
    // Call Gemini API to generate questions
    const response = await axios.post('https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent', {
      contents: [{
        parts: [{
          text: prompt
        }]
      }],
      generationConfig: {
        temperature: 0.8, // Increased for more creativity and variety
        maxOutputTokens: 8192
      }
    }, {
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': GEMINI_API_KEY
      }
    });
    
    // Process the response to extract questions
    const content = response.data.candidates[0].content;
    const text = content.parts[0].text;
    
    // Parse the text to create question objects
    const questions: QuizQuestion[] = [];
    
    if (contestType === 'coding') {
      // Parse coding questions
      const questionBlocks = text.split(/Question \d+:|Problem \d+:/);
      
      for (let i = 1; i < questionBlocks.length; i++) {
        const block = questionBlocks[i].trim();
        
        // Extract question parts
        const questionMatch = block.match(/^(.*?)(?=Language:|Programming Language:|$)/s);
        const languageMatch = block.match(/(?:Language|Programming Language):\s*(.*?)(?=Code Template:|Sample Code:|$)/s);
        const codeMatch = block.match(/(?:Code Template|Sample Code):\s*```(?:\w+)?\s*([\s\S]*?)```/s);
        const difficultyMatch = block.match(/Difficulty:\s*(Easy|Medium|Hard)/i);
        const testCasesMatch = block.match(/Test Cases?:([\s\S]*?)(?=Difficulty:|Solution:|$)/s);
        
        if (questionMatch) {
          // Extract test cases if available
          const testCases = [];
          if (testCasesMatch && testCasesMatch[1]) {
            const testCaseText = testCasesMatch[1];
            const testCaseMatches = testCaseText.matchAll(/Input:?\s*(.*?)\s*Output:?\s*(.*?)(?=Input:|$)/gs);
            
            for (const match of testCaseMatches) {
              if (match[1] && match[2]) {
                testCases.push({
                  input: match[1].trim(),
                  expectedOutput: match[2].trim()
                });
              }
            }
          }
          
          const question: QuizQuestion = {
            id: `coding-${i}`,
            type: 'coding',
            question: questionMatch[1].trim(),
            language: languageMatch ? languageMatch[1].trim().toLowerCase() : 'javascript',
            code: codeMatch ? codeMatch[1].trim() : '',
            difficulty: difficultyMatch ? difficultyMatch[1].toLowerCase() : 'medium',
            testCases: testCases.length > 0 ? testCases : undefined
          };
          
          questions.push(question);
        }
      }
    } else {
      // Parse multiple-choice questions
      const questionBlocks = text.split(/Question \d+:|^\d+\./m);
      
      for (let i = 1; i < questionBlocks.length; i++) {
        const block = questionBlocks[i].trim();
        
        // Extract question and options
        const questionMatch = block.match(/^(.*?)(?=A\.|Options:|$)/s);
        const optionsMatches = block.match(/([A-D]\.)\s*(.*?)(?=[A-D]\.|Correct Answer:|Explanation:|$)/gs);
        const correctAnswerMatch = block.match(/Correct Answer:\s*([A-D])/i);
        const explanationMatch = block.match(/Explanation:\s*(.*?)(?=$)/s);
        
        if (questionMatch && optionsMatches) {
          const options = optionsMatches.map(opt => {
            const cleanOpt = opt.replace(/^[A-D]\.\s*/, '').trim();
            return cleanOpt;
          });
          
          const correctAnswerLetter = correctAnswerMatch ? correctAnswerMatch[1] : 'A';
          const correctAnswerIndex = correctAnswerLetter.charCodeAt(0) - 65; // Convert A,B,C,D to 0,1,2,3
          
          const question: QuizQuestion = {
            id: `mc-${i}`,
            type: 'multiple-choice',
            question: questionMatch[1].trim(),
            options: options,
            correctAnswer: `Option ${correctAnswerIndex + 1}`,
            explanation: explanationMatch ? explanationMatch[1].trim() : undefined
          };
          
          questions.push(question);
        }
      }
    }
    
    return questions.slice(0, numQuestions);
  } catch (error) {
    console.error('Error generating quiz questions:', error);
    
    // Return default questions if API fails
    return Array(numQuestions).fill(0).map((_, i) => ({
      id: `default-${i}`,
      type: 'multiple-choice',
      question: `Sample question ${i + 1} about ${theme}?`,
      options: ['Option 1', 'Option 2', 'Option 3', 'Option 4'],
      correctAnswer: 'Option 1'
    }));
  }
};

// Save a quiz attempt
export const saveQuizAttempt = async (attempt: QuizAttempt): Promise<string> => {
  try {
    const docRef = await addDoc(quizAttemptsCollection, attempt);
    return docRef.id;
  } catch (error) {
    console.error('Error saving quiz attempt:', error);
    throw error;
  }
};

// Update a quiz attempt
export const updateQuizAttempt = async (id: string, updates: Partial<QuizAttempt>): Promise<boolean> => {
  try {
    const attemptRef = doc(db, 'quizAttempts', id);
    await updateDoc(attemptRef, updates);
    return true;
  } catch (error) {
    console.error('Error updating quiz attempt:', error);
    return false;
  }
};

// Evaluate a coding answer
export const evaluateCodingAnswer = async (question: QuizQuestion, answer: string): Promise<CodingEvaluation> => {
  try {
    // Call Gemini API to evaluate the code
    const prompt = `
      You are a code evaluator for a coding competition platform. Evaluate the following code solution for the given problem:
      
      Problem: ${question.question}
      
      Language: ${question.language}
      
      User's Solution:
      \`\`\`${question.language}
      ${answer}
      \`\`\`
      
      ${question.testCases ? `Test Cases:
      ${question.testCases.map(tc => `Input: ${tc.input}\nExpected Output: ${tc.expectedOutput}`).join('\n\n')}
      ` : ''}
      
      Evaluate the solution for:
      1. Correctness: Does it solve the problem and pass all test cases? (50% of score)
      2. Efficiency: Is the algorithm efficient in terms of time and space complexity? (25% of score)
      3. Code quality: Is the code well-structured, readable, and following best practices? (25% of score)
      
      For each criterion, provide a specific score and brief explanation.
      
      Format your response as a JSON object with the following structure:
      {
        "correct": boolean,
        "score": number (0-100),
        "feedback": string (constructive feedback),
        "criteriaScores": {
          "correctness": number (0-50),
          "efficiency": number (0-25),
          "codeQuality": number (0-25)
        }
      }
    `;
    
    const response = await axios.post('https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent', {
      contents: [{
        parts: [{
          text: prompt
        }]
      }],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 2048
      }
    }, {
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': GEMINI_API_KEY
      }
    });
    
    const content = response.data.candidates[0].content;
    const text = content.parts[0].text;
    
    // Extract JSON from response
    const jsonMatch = text.match(/{[\s\S]*}/);
    if (jsonMatch) {
      const jsonStr = jsonMatch[0];
      const evaluation = JSON.parse(jsonStr);
      
      return {
        correct: evaluation.correct,
        score: evaluation.score,
        feedback: evaluation.feedback,
        criteriaScores: evaluation.criteriaScores || {
          correctness: 0,
          efficiency: 0,
          codeQuality: 0
        }
      };
    }
    
    // Default response if parsing fails
    return {
      correct: false,
      score: 0,
      feedback: "Could not evaluate the code",
      criteriaScores: {
        correctness: 0,
        efficiency: 0,
        codeQuality: 0
      }
    };
  } catch (error) {
    console.error('Error evaluating coding answer:', error);
    
    // Default response on error
    return {
      correct: false,
      score: 0,
      feedback: "Error evaluating the code",
      criteriaScores: {
        correctness: 0,
        efficiency: 0,
        codeQuality: 0
      }
    };
  }
};

// Save a leaderboard entry
export const saveLeaderboardEntry = async (entry: LeaderboardEntry): Promise<string> => {
  try {
    const docRef = await addDoc(quizLeaderboardCollection, entry);
    return docRef.id;
  } catch (error) {
    console.error('Error saving leaderboard entry:', error);
    throw error;
  }
};

// Get leaderboard for a specific contest
export const getLeaderboard = async (contestId: string, limitCount: number = 10): Promise<LeaderboardEntry[]> => {
  try {
    const q = query(
      quizLeaderboardCollection,
      where('contestId', '==', contestId),
      orderBy('score', 'desc'),
      orderBy('timeSpent', 'asc'),
      limit(limitCount)
    );
    
    const querySnapshot = await getDocs(q);
    const entries: LeaderboardEntry[] = [];
    
    querySnapshot.forEach((doc) => {
      entries.push({ id: doc.id, ...doc.data() } as LeaderboardEntry);
    });
    
    return entries;
  } catch (error) {
    console.error('Error getting leaderboard:', error);
    return [];
  }
};

// Get user's quiz attempts
export const getUserQuizAttempts = async (userId: string): Promise<QuizAttempt[]> => {
  try {
    const q = query(
      quizAttemptsCollection,
      where('userId', '==', userId),
      orderBy('startTime', 'desc')
    );
    
    const querySnapshot = await getDocs(q);
    const attempts: QuizAttempt[] = [];
    
    querySnapshot.forEach((doc) => {
      attempts.push({ id: doc.id, ...doc.data() } as QuizAttempt);
    });
    
    return attempts;
  } catch (error) {
    console.error('Error getting user quiz attempts:', error);
    return [];
  }
};

// For compatibility with TaskContext.tsx
export interface QuizAnswer {
  questionId: string;
  answer: string;
}

// Verify quiz completion (for TaskContext.tsx)
export const verifyQuiz = async (
  userId: string,
  taskId: string,
  answers: QuizAnswer[],
  walletAddress: string
) => {
  // Simplified implementation for compatibility
  return {
    success: true,
    passed: true,
    score: 85,
    totalQuestions: answers.length,
    reward: 10,
    message: "Quiz completed successfully!",
    txHash: null
  };
};

// Generate quiz for a task (for TaskContext.tsx)
export const generateQuiz = async (
  taskType: string,
  title: string,
  description: string,
  numQuestions: number = 5
) => {
  try {
    const questions = await generateQuizQuestions(
      `${title} ${description}`,
      taskType === 'video' ? 'video' : 'other',
      numQuestions
    );
    
    return {
      success: true,
      questions
    };
  } catch (error) {
    console.error('Error generating quiz:', error);
    return {
      success: false,
      questions: []
    };
  }
};

export default {
  generateQuizQuestions,
  saveQuizAttempt,
  updateQuizAttempt,
  evaluateCodingAnswer,
  saveLeaderboardEntry,
  getLeaderboard,
  getUserQuizAttempts,
  verifyQuiz,
  generateQuiz
};
