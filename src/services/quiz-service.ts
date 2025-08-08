import { collection, addDoc, getDocs, doc, getDoc, updateDoc, query, where, orderBy, limit } from 'firebase/firestore';
import firebaseService from "./firebase";
import { GoogleGenerativeAI, GenerativeModel } from "@google/generative-ai";

// Get the db instance from the imported service
const db = firebaseService.db;

// Collections
const quizAttemptsCollection = collection(db, 'quizAttempts');
const quizLeaderboardCollection = collection(db, 'quizLeaderboard');

// Get Gemini API key 
const GEMINI_API_KEY = 'AIzaSyC9YKF89cnfSAAzM6TilPY29Ea9LeiIf8s';
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

// Cache the model instance for better performance
let modelInstance: GenerativeModel | null = null;

// Initialize model with configuration
function getModel(modelName = "gemini-2.0-flash") {
  if (!modelInstance) {
    console.log(`Initializing Gemini model: ${modelName}`);
    modelInstance = genAI.getGenerativeModel({
      model: modelName,
      generationConfig: {
        maxOutputTokens: 8192,
        temperature: 0.8,
        topP: 0.9,
        topK: 40,
      },
    });
  }
  return modelInstance;
}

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
  passed: boolean;
  score: number;
  feedback: string;
  criteriaScores?: {
    correctness: number;
    efficiency: number;
    codeQuality: number;
  };
}

// For compatibility with TaskContext.tsx
export interface QuizAnswer {
  questionId: string;
  answer: string;
}

// Generate quiz questions based on contest type and theme
export const generateQuizQuestions = async (
  theme: string,
  contestType: 'coding' | 'video' | 'other',
  numQuestions: number = 10
): Promise<QuizQuestion[]> => {
  try {
    console.log(`Generating ${numQuestions} quiz questions for type ${contestType} with theme: ${theme}`);
    
    // Add randomization seed to ensure variety in questions
    const randomSeed = `${Date.now()}-${Math.random().toString(36).substring(2, 10)}`;
    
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
      
      Make sure questions are diverse in difficulty and concepts covered.
      Focus on practical application rather than theoretical concepts where possible.`;
    } else {
      // For 'other' type contests
      prompt = `Generate ${numQuestions} unique and engaging multiple-choice questions about ${theme}.
      Use the random seed ${randomSeed} to ensure variety.
      
      For each question, include:
      1. A clear, interesting question that challenges understanding of the topic
      2. 4 answer options where only one is correct
      3. The correct answer
      4. A brief explanation of why the correct answer is right
      
      Make sure questions are directly relevant to "${theme}" and cover different aspects of the topic.
      Create questions that range from easier to more challenging to test different levels of knowledge.
      Format each question as:
      
      Question 1: [Question text]
      A. [Option 1]
      B. [Option 2]
      C. [Option 3]
      D. [Option 4]
      Correct Answer: [Letter]
      Explanation: [Explanation text]`;
    }
    
    try {
      // Get the model - explicitly use gemini-2.0-flash for better performance
      const model = getModel("gemini-2.0-flash");
      
      // Generate content using the Google Generative AI library with improved error handling
      console.log("Calling Gemini API to generate questions...");
      
      // Use a timeout to prevent indefinite waiting
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error("Gemini API request timed out")), 30000);
      });
      
      // Race between actual request and timeout
      const result = await Promise.race([
        model.generateContent({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.9,
            maxOutputTokens: 8192,
          },
        }),
        timeoutPromise
      ]) as any;
      
      console.log("Successfully received Gemini API response");
      const response = await result.response;
      const generatedText = response.text();
      
      // Parse the response based on contest type
      const questions: QuizQuestion[] = parseQuestionsFromText(generatedText, contestType);
      console.log(`Successfully parsed ${questions.length} questions from Gemini response`);
      
      // If we didn't get enough questions, add some fallback ones
      if (questions.length < numQuestions / 2) {
        console.log(`Not enough questions generated (${questions.length}), adding fallbacks`);
        const fallbacks = generateFallbackQuestions(contestType, numQuestions - questions.length);
        questions.push(...fallbacks);
      }
      
      // Add unique IDs to each question
      return questions.map((q, idx) => ({
        ...q,
        id: `q-${Date.now()}-${idx}`
      }));
    } catch (error) {
      console.error("Error generating questions with Gemini:", error);
      // Return fallback questions if API call fails
      console.log("Falling back to pre-defined questions due to API error");
      return generateFallbackQuestions(contestType, numQuestions);
    }
  } catch (error) {
    console.error('Error in generateQuizQuestions:', error);
    // Return fallback questions as a last resort
    return generateFallbackQuestions(contestType, numQuestions);
  }
};

// Parse questions from Gemini response text
const parseQuestionsFromText = (text: string, contestType: 'coding' | 'video' | 'other'): QuizQuestion[] => {
  const questions: QuizQuestion[] = [];
  
  if (contestType === 'coding') {
    // Parse coding questions with improved regex patterns
    const questionBlocks = text.split(/Question \d+:|Problem \d+:|Challenge \d+:/);
    for (let i = 1; i < Math.min(questionBlocks.length, 12); i++) {
      const block = questionBlocks[i].trim();
      
      // Enhanced parsing with more flexible pattern matching
      const questionMatch = block.match(/^(.*?)(?=Language:|Programming Language:|Code Language:|$)/s);
      const languageMatch = block.match(/(?:Language|Programming Language|Code Language):\s*(.*?)(?=Code Template:|Sample Code:|Initial Code:|$)/s);
      const codeMatch = block.match(/(?:Code Template|Sample Code|Initial Code):\s*```(?:\w+)?\s*([\s\S]*?)```/s);
      const difficultyMatch = block.match(/Difficulty:\s*(Easy|Medium|Hard)/i);
      const testCasesMatch = block.match(/Test Cases?:([\s\S]*?)(?=Difficulty:|Solution:|Explanation:|$)/s);
      const explanationMatch = block.match(/(?:Explanation|Solution):\s*([\s\S]*?)(?=Question \d+:|Problem \d+:|$)/s);
      
      if (questionMatch) {
        // Extract test cases with improved parsing
        const testCases = [];
        if (testCasesMatch && testCasesMatch[1]) {
          const testCaseText = testCasesMatch[1];
          const testCaseMatches = testCaseText.matchAll(/(?:Input|Example Input|Test Input)?:?\s*(.*?)(?:\n|\r\n|\r)(?:Output|Expected Output|Example Output)?:?\s*(.*?)(?=(?:Input|Example|Test Case|$))/gs);
          
          for (const match of Array.from(testCaseMatches)) {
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
          difficulty: difficultyMatch 
            ? difficultyMatch[1].toLowerCase() as 'easy' | 'medium' | 'hard'
            : 'medium',
          testCases: testCases.length > 0 ? testCases : undefined,
          explanation: explanationMatch ? explanationMatch[1].trim() : undefined
        };
        
        questions.push(question);
      }
    }
  } else {
    // Parse multiple-choice questions with improved regex patterns
    const questionBlocks = text.split(/Question \d+:|^\d+\.|Problem \d+:/m);
    for (let i = 1; i < Math.min(questionBlocks.length, 12); i++) {
      const block = questionBlocks[i].trim();
      
      // Enhanced parsing
      const questionMatch = block.match(/^(.*?)(?=(?:[A-D]\.)|Options:|Choices:|$)/s);
      const optionsMatches = block.match(/([A-D]\.)\s*(.*?)(?=(?:[A-D]\.)|Correct Answer:|Answer:|Explanation:|$)/gs);
      const correctAnswerMatch = block.match(/(?:Correct Answer|Answer):\s*([A-D])/i);
      const explanationMatch = block.match(/(?:Explanation|Reasoning):\s*([\s\S]*?)(?=Question \d+:|^\d+\.|$)/s);
      
      if (questionMatch && optionsMatches && correctAnswerMatch) {
        const options = optionsMatches.map(option => {
          const optionText = option.substring(3).trim();
          return optionText;
        });
        
        const question: QuizQuestion = {
          id: `mc-${i}`,
          type: 'multiple-choice',
          question: questionMatch[1].trim(),
          options,
          correctAnswer: correctAnswerMatch[1].trim(),
          explanation: explanationMatch ? explanationMatch[1].trim() : undefined
        };
        
        questions.push(question);
      }
    }
  }
  
  return questions;
};

// Fallback questions if API fails
const generateFallbackQuestions = (contestType: 'coding' | 'video' | 'other', numQuestions: number): QuizQuestion[] => {
  const questions: QuizQuestion[] = [];
  
  if (contestType === 'coding') {
    const codingQuestions = [
      {
        question: "Create a function that calculates the total cost of items with tax",
        language: "javascript",
        code: `/**
 * Calculate the total cost of items with tax applied
 * @param {Array} items - Array of item prices
 * @param {number} taxRate - Tax rate as a decimal (e.g., 0.1 for 10%)
 * @return {number} - Total cost including tax
 */
function calculateTotal(items, taxRate) {
  // Your code here
  
  // Example steps:
  // 1. Calculate the sum of all items
  // 2. Apply the tax rate
  // 3. Return the total
}

// Example usage:
// calculateTotal([10, 20, 30], 0.1) should return 66
// calculateTotal([15, 25], 0.2) should return 48`,
        difficulty: 'easy' as const,
        explanation: "This function should iterate through each item, add up their prices, and apply the tax rate to get the final total."
      },
      {
        question: "Implement a function to check if a string is a palindrome",
        language: "javascript",
        code: `/**
 * Check if a string is a palindrome (reads the same forwards and backwards)
 * @param {string} str - The string to check
 * @return {boolean} - True if palindrome, false otherwise
 */
function isPalindrome(str) {
  // Your code here
  
  // Tips:
  // 1. You may want to normalize the string (remove spaces, punctuation, etc.)
  // 2. A palindrome reads the same backward as forward
}

// Examples:
// isPalindrome("radar") should return true
// isPalindrome("hello") should return false`,
        difficulty: 'easy' as const,
        explanation: "A palindrome reads the same backward as forward. Your function should handle case sensitivity and remove non-alphanumeric characters."
      },
      {
        question: "Write a function to find the largest number in an array",
        language: "javascript",
        code: `/**
 * Find the largest number in an array
 * @param {number[]} numbers - Array of numbers
 * @return {number} - The largest number or null if array is empty
 */
function findLargest(numbers) {
  // Your code here
  
  // Handle edge cases like empty arrays
  
  // Find and return the largest number
}

// Examples:
// findLargest([3, 7, 2, 9, 1]) should return 9
// findLargest([]) should handle empty array`,
        difficulty: 'easy' as const,
        explanation: "This function should return the largest number in the input array, handling edge cases like empty arrays."
      },
      {
        question: "Write a program that prints 'Hello World' to the console",
        language: "javascript",
        code: `/**
 * Print "Hello World" to the console
 * 
 * Complete the code below to print the exact text: Hello World
 */

// Your code here

`,
        difficulty: 'easy' as const,
        explanation: "This is a basic exercise to print the text 'Hello World' to the console using the appropriate method for the selected programming language."
      },
      {
        question: "Create a function that merges two sorted arrays",
        language: "javascript",
        code: `/**
 * Merge two sorted arrays into a single sorted array
 * @param {number[]} arr1 - First sorted array
 * @param {number[]} arr2 - Second sorted array
 * @return {number[]} - Merged sorted array
 */
function mergeSortedArrays(arr1, arr2) {
  // Your code here
  
  // Tips:
  // You could use two pointers to track position in each array
  // Or explore other approaches!
}

// Examples:
// mergeSortedArrays([1, 3, 5], [2, 4, 6]) should return [1, 2, 3, 4, 5, 6]
// mergeSortedArrays([1, 5, 9], [2, 6, 10]) should return [1, 2, 5, 6, 9, 10]`,
        difficulty: 'medium' as const,
        explanation: "The function should combine two already sorted arrays into a single sorted array, maintaining the correct order."
      },
      {
        question: "Implement a basic calculator that can evaluate simple expressions",
        language: "javascript",
        code: `/**
 * Evaluate a simple mathematical expression
 * @param {string} expression - A string containing a mathematical expression (e.g., "2+3*4")
 * @return {number} - The result of evaluating the expression
 */
function calculate(expression) {
  // Your code here
  
  // Steps to consider:
  // 1. Parse the expression
  // 2. Handle the order of operations (PEMDAS)
  // 3. Return the result
}

// Examples:
// calculate("2+3") should return 5
// calculate("2*3+4") should return 10
// calculate("10-2*3") should return 4`,
        difficulty: 'hard' as const,
        explanation: "Your calculator should handle addition, subtraction, multiplication, and division with proper order of operations."
      }
    ];
    
    for (let i = 0; i < Math.min(numQuestions, codingQuestions.length); i++) {
      // For Hello World questions, provide language-specific templates
      if (codingQuestions[i].question.toLowerCase().includes('hello world')) {
        // Create question object with the right type to avoid TS errors
        const question: Partial<QuizQuestion> = {
          ...codingQuestions[i],
          id: `fallback-coding-${i}`,
          type: 'coding' as const
        };
        
        // Customize based on language if specified
        if (question.language === 'python') {
          question.code = `# Write a Python program to print "Hello World"
# Your code should exactly output: Hello World

# Your code here

`;
          question.testCases = [
            { input: "", expectedOutput: "Hello World" }
          ];
        } else if (question.language === 'java') {
          question.code = `// Write a Java program to print "Hello World"
// Your code should exactly output: Hello World

public class Main {
  public static void main(String[] args) {
    // Your code here
    
  }
}`;
          question.testCases = [
            { input: "", expectedOutput: "Hello World" }
          ];
        } else if (question.language === 'cpp') {
          question.code = `// Write a C++ program to print "Hello World"
// Your code should exactly output: Hello World

#include <iostream>

int main() {
  // Your code here
  
  return 0;
}`;
          question.testCases = [
            { input: "", expectedOutput: "Hello World" }
          ];
        } else {
          // Default to JavaScript
          question.code = `// Write code to print "Hello World" to the console
// Your code should exactly output: Hello World

// Your code here

`;
          question.testCases = [
            { input: "", expectedOutput: "Hello World" }
          ];
        }
        
        // Add the fully prepared question to the list
        questions.push(question as QuizQuestion);
      } else {
        // For non-Hello World questions, add them as-is
        questions.push({
          id: `fallback-coding-${i}`,
          type: 'coding',
          ...codingQuestions[i],
          testCases: [
            { input: "Example input 1", expectedOutput: "Example output 1" },
            { input: "Example input 2", expectedOutput: "Example output 2" }
          ]
        });
      }
    }
  } else {
    // Fallback multiple choice questions
    const multipleChoiceQuestions = [
      {
        question: "What is the primary purpose of React's virtual DOM?",
        options: [
          "To render HTML directly to the browser",
          "To minimize direct manipulation of the DOM for better performance",
          "To enable server-side rendering",
          "To validate HTML syntax"
        ],
        correctAnswer: "B",
        explanation: "React's virtual DOM exists to minimize expensive DOM operations by comparing the virtual representation with the actual DOM and only updating what's changed."
      },
      {
        question: "Which data structure operates on a LIFO (Last In, First Out) principle?",
        options: [
          "Queue",
          "Linked List",
          "Stack",
          "Tree"
        ],
        correctAnswer: "C",
        explanation: "A stack follows the Last In, First Out principle, where the last element added is the first one to be removed."
      },
      {
        question: "What is the time complexity of binary search?",
        options: [
          "O(n)",
          "O(log n)",
          "O(n log n)",
          "O(1)"
        ],
        correctAnswer: "B",
        explanation: "Binary search has a time complexity of O(log n) because it divides the search space in half with each iteration."
      },
      {
        question: "What is the purpose of a RESTful API?",
        options: [
          "To create user interfaces",
          "To define database schemas",
          "To enable communication between client and server",
          "To compress data for storage"
        ],
        correctAnswer: "C",
        explanation: "RESTful APIs provide a standardized way for clients to communicate with servers, allowing for resource manipulation through HTTP methods."
      },
      {
        question: "Which of these is not a JavaScript data type?",
        options: [
          "Symbol",
          "Boolean",
          "Character",
          "Undefined"
        ],
        correctAnswer: "C",
        explanation: "JavaScript does not have a 'Character' data type. Individual characters are represented as strings of length 1."
      }
    ];
    
    for (let i = 0; i < Math.min(numQuestions, multipleChoiceQuestions.length); i++) {
      questions.push({
        id: `fallback-mc-${i}`,
        type: 'multiple-choice',
        ...multipleChoiceQuestions[i]
      });
    }
  }
  
  return questions;
};

// Evaluate a coding answer
export const evaluateCodingAnswer = async (question: QuizQuestion, answer: string): Promise<CodingEvaluation> => {
  try {
    // Normalize language to lowercase
    const language = (question.language || 'javascript').toLowerCase();
    
    // Fast path for Hello World problems - evaluate directly without calling AI
    if (question.question.toLowerCase().includes('hello world') && 
        question.testCases && 
        question.testCases.some(tc => tc.expectedOutput.includes('Hello World'))) {
      
      // Check for correct Hello World implementation based on language
      let isCorrect = false;
      let feedback = "";
      
      if (language === 'python') {
        isCorrect = answer.includes('print("Hello World")') || answer.includes("print('Hello World')");
        if (!isCorrect && answer.includes('print(')) {
          feedback = "Your code includes the print function but the output doesn't match exactly. Make sure you're printing exactly 'Hello World' with correct capitalization.";
        }
      } else if (language === 'javascript') {
        isCorrect = answer.includes('console.log("Hello World")') || answer.includes("console.log('Hello World')");
        if (!isCorrect) {
          if (answer.includes('print(')) {
            feedback = "In JavaScript, use console.log() instead of print() to output to the console. The correct syntax is: console.log(\"Hello World\");";
          } else if (answer.includes('console.log(')) {
            feedback = "Your code includes console.log() but the output doesn't match exactly. Make sure you're printing exactly 'Hello World' with correct capitalization.";
          }
        }
      } else if (language === 'java') {
        isCorrect = answer.includes('System.out.println("Hello World")');
        if (!isCorrect && answer.includes('System.out.println(')) {
          feedback = "Your code includes System.out.println() but the output doesn't match exactly. Make sure you're printing exactly 'Hello World' with correct capitalization.";
        }
      } else if (language === 'cpp') {
        isCorrect = answer.includes('std::cout << "Hello World"') || answer.includes('cout << "Hello World"');
        if (!isCorrect && (answer.includes('cout') || answer.includes('std::cout'))) {
          feedback = "Your code includes cout but the output doesn't match exactly. Make sure you're printing exactly 'Hello World' with correct capitalization.";
        }
      }
      
      // If we determined correctness, return the result without calling AI
      if (isCorrect || feedback) {
        const score = isCorrect ? 100 : 30;
        const correctnessScore = isCorrect ? 50 : 0;
        
        if (isCorrect && !feedback) {
          feedback = `Correct! Your ${language} code successfully prints "Hello World" to the console.`;
        }
        
        return {
          correct: isCorrect,
          passed: isCorrect,
          score: score,
          feedback: feedback || `Your code does not correctly print "Hello World". Please check your syntax in ${language}.`,
          criteriaScores: {
            correctness: correctnessScore,
            efficiency: 25, // Efficiency is perfect for Hello World
            codeQuality: isCorrect ? 25 : 5
          }
        };
      }
    }
    
    // For other problems or if fast path didn't return, use the AI evaluator
    // Get the model
    const model = getModel("gemini-2.0-flash");
    
    // Create language-specific evaluation hints
    let languageHints = "";
    if (language === 'python') {
      languageHints = "For Python, check proper indentation, use of print() function, and correct string syntax.";
    } else if (language === 'javascript') {
      languageHints = "For JavaScript, check proper use of console.log(), semicolons, and correct string syntax.";
    } else if (language === 'java') {
      languageHints = "For Java, check class structure, System.out.println() usage, and proper method signatures.";
    } else if (language === 'cpp') {
      languageHints = "For C++, check includes, proper namespace usage, and correct iostream syntax.";
    }
    
    // Create the evaluation prompt
    const prompt = `
      You are a code evaluator for a coding competition platform. Evaluate the following code solution for the given problem:
      
      Problem: ${question.question}
      
      Language: ${language}
      
      User's Solution:
      \`\`\`${language}
      ${answer}
      \`\`\`
      
      ${question.testCases ? `Test Cases:
      ${question.testCases.map(tc => `Input: ${tc.input || "(no input)"}\nExpected Output: ${tc.expectedOutput}`).join('\n\n')}
      ` : ''}
      
      ${languageHints}
      
      Evaluate the solution for:
      1. Correctness: Does it solve the problem and pass all test cases? (50% of score)
      2. Efficiency: Is the algorithm efficient in terms of time and space complexity? (25% of score)
      3. Code quality: Is the code well-structured, readable, and following best practices? (25% of score)
      
      For each criterion, provide a specific score and brief explanation.
      
      Format your response as a JSON object with the following structure:
      {
        "correct": boolean,
        "passed": boolean,
        "score": number (0-100),
        "feedback": string (constructive feedback),
        "criteriaScores": {
          "correctness": number (0-50),
          "efficiency": number (0-25),
          "codeQuality": number (0-25)
        }
      }
    `;
    
    // Use a timeout to prevent indefinite waiting
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error("Gemini API request timed out")), 30000);
    });
    
    // Race between actual request and timeout
    const result = await Promise.race([
      model.generateContent({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 2048,
        },
      }),
      timeoutPromise
    ]) as any;
    
    const response = await result.response;
    const text = response.text();
    
    // Extract JSON from response with improved regex
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        const jsonStr = jsonMatch[0];
        const evaluation = JSON.parse(jsonStr);
        
        // Validate evaluation format
        return {
          correct: Boolean(evaluation.correct),
          passed: Boolean(evaluation.passed),
          score: Number(evaluation.score) || 0,
          feedback: String(evaluation.feedback) || "Code was evaluated",
          criteriaScores: evaluation.criteriaScores || {
            correctness: 0,
            efficiency: 0,
            codeQuality: 0
          }
        };
      } catch (parseError) {
        console.error('Error parsing JSON from evaluator:', parseError);
        // Fall back to default response
      }
    }
    
    // Default response if parsing fails
    return {
      correct: false,
      passed: false,
      score: 0,
      feedback: "Could not evaluate the code properly. Please try again.",
      criteriaScores: {
        correctness: 0,
        efficiency: 0,
        codeQuality: 0
      }
    };
  } catch (error) {
    console.error('Error evaluating coding answer:', error);
    
    // More descriptive default response on error
    return {
      correct: false,
      passed: false,
      score: 0,
      feedback: "There was an error evaluating your code. Our evaluation service might be temporarily unavailable.",
      criteriaScores: {
        correctness: 0,
        efficiency: 0,
        codeQuality: 0
      }
    };
  }
};

// Save quiz attempt safely
export const saveQuizAttempt = async (attempt: QuizAttempt): Promise<string> => {
  try {
    const docRef = await addDoc(quizAttemptsCollection, attempt);
    console.log("Successfully saved quiz attempt with ID:", docRef.id);
    return docRef.id;
  } catch (error) {
    console.error("Error saving quiz attempt:", error);
    throw error;
  }
};

// Update quiz attempt safely
export const updateQuizAttempt = async (id: string, updates: Partial<QuizAttempt>): Promise<boolean> => {
  try {
    const docRef = doc(db, 'quizAttempts', id);
    await updateDoc(docRef, updates);
    console.log("Successfully updated quiz attempt:", id);
    return true;
  } catch (error) {
    console.error("Error updating quiz attempt:", error);
    return false;
  }
};

// Save leaderboard entry safely
export const saveLeaderboardEntry = async (entry: LeaderboardEntry): Promise<string> => {
  try {
    const docRef = await addDoc(quizLeaderboardCollection, entry);
    console.log("Successfully saved leaderboard entry with ID:", docRef.id);
    return docRef.id;
  } catch (error) {
    console.error("Error saving leaderboard entry:", error);
    throw error;
  }
};

// Get leaderboard data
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
    
    querySnapshot.forEach(doc => {
      const data = doc.data() as LeaderboardEntry;
      entries.push({
        ...data,
        id: doc.id
      });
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
    
    querySnapshot.forEach(doc => {
      const data = doc.data() as QuizAttempt;
      attempts.push({
        ...data,
        id: doc.id
      });
    });
    
    return attempts;
  } catch (error) {
    console.error('Error getting user quiz attempts:', error);
    return [];
  }
};

// Verify quiz completion (for TaskContext.tsx)
export const verifyQuiz = async (
  userId: string,
  taskId: string,
  answers: QuizAnswer[],
  walletAddress: string
) => {
  try {
    // This is a simplified implementation
    // In a real app, you would validate the answers, check if the user passed, etc.
    
    return {
      success: true,
      message: 'Quiz completed successfully!'
    };
  } catch (error) {
    console.error('Error verifying quiz:', error);
    return {
      success: false,
      message: 'Failed to verify quiz completion.'
    };
  }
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

// The service object
const quizService = {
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

// Export both the default object and named exports
export default quizService; 