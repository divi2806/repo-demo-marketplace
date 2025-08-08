import React, { useState, useEffect } from 'react';
import Editor from '@monaco-editor/react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select';
import { Label } from './label';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './tooltip';
import { Button } from './button';
import { Play, RefreshCw, Info } from 'lucide-react';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language?: string;
  height?: string;
  theme?: string;
  onRunCode?: (code: string) => void;
  testCases?: Array<{ input: string; expectedOutput: string }>;
  problemTitle?: string;
}

// Function to generate templates based on the problem and language
const generateTemplate = (language: string, problemTitle?: string): string => {
  // Default empty templates for each language
  const emptyTemplates: Record<string, string> = {
    javascript: `// Write your JavaScript solution here
`,
    typescript: `// Write your TypeScript solution here
`,
    python: `# Write your Python solution here
`,
    java: `// Write your Java solution here
public class Main {
  public static void main(String[] args) {
    // Your solution code here
  }
}`,
    cpp: `#include <iostream>

int main() {
    // Write your C++ solution here
    return 0;
}`,
  };

  // If no problem title is provided, return the empty template
  if (!problemTitle) {
    return emptyTemplates[language] || emptyTemplates.javascript;
  }

  // Convert problem title to lowercase for easier matching
  const title = problemTitle.toLowerCase();

  // Generate templates based on specific problem types
  if (title.includes('hello world')) {
    // Hello World problem templates
    if (language === 'javascript') {
      return `// Write a JavaScript program to print Hello World
// Your code should output: Hello World

// Your code here:

`;
    } else if (language === 'typescript') {
      return `// Write a TypeScript program to print Hello World
// Your code should output: Hello World

// Your code here:

`;
    } else if (language === 'python') {
      return `# Write a Python program to print Hello World
# Your code should output: Hello World

# Your code here:

`;
    } else if (language === 'java') {
      return `// Write a Java program to print Hello World
// Your code should output: Hello World

public class Main {
  public static void main(String[] args) {
    // Your code here:
    
  }
}`;
    } else if (language === 'cpp') {
      return `// Write a C++ program to print Hello World
// Your code should output: Hello World

#include <iostream>

int main() {
    // Your code here:
    
    return 0;
}`;
    }
  } else if (title.includes('palindrome')) {
    // Palindrome problem templates
    if (language === 'javascript') {
      return `/**
 * Check if a string is a palindrome (reads the same forwards and backwards)
 * @param {string} str - The string to check
 * @return {boolean} - True if palindrome, false otherwise
 */
function isPalindrome(str) {
  // Your code here
  
}
`;
    } else if (language === 'python') {
      return `# Function to check if a string is a palindrome
# Returns True if the string is a palindrome, False otherwise
def is_palindrome(s):
    # Your code here
    
    pass
`;
    }
  } else if (title.includes('fibonacci')) {
    // Fibonacci problem templates
    if (language === 'javascript') {
      return `/**
 * Generate the nth Fibonacci number
 * @param {number} n - Position in the sequence (0-indexed)
 * @return {number} - The nth Fibonacci number
 */
function fibonacci(n) {
  // Your code here
  
}
`;
    } else if (language === 'python') {
      return `# Function to generate the nth Fibonacci number
# Returns the nth number in the sequence (0-indexed)
def fibonacci(n):
    # Your code here
    
    pass
`;
    }
  } else if (title.includes('calculator') || title.includes('evaluate')) {
    // Calculator/expression evaluation templates
    if (language === 'javascript') {
      return `/**
 * Evaluate a simple mathematical expression
 * @param {string} expression - A mathematical expression (e.g., "2+3*4")
 * @return {number} - The result of evaluating the expression
 */
function calculate(expression) {
  // Your code here
  
}
`;
    }
  }

  // For any other problems, return the generic template
  return emptyTemplates[language] || emptyTemplates.javascript;
};

// Available languages
const languages = [
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'python', label: 'Python' },
  { value: 'java', label: 'Java' },
  { value: 'cpp', label: 'C++' },
];

const CodeEditor: React.FC<CodeEditorProps> = ({
  value,
  onChange,
  language = 'javascript',
  height = '400px',
  theme = 'vs-dark',
  onRunCode,
  testCases = [],
  problemTitle,
}) => {
  const [selectedLanguage, setSelectedLanguage] = useState(language.toLowerCase());
  const [editorValue, setEditorValue] = useState(value);
  const [isRunning, setIsRunning] = useState(false);

  // Initialize with the provided value or template if empty
  useEffect(() => {
    if (!value) {
      const template = generateTemplate(selectedLanguage, problemTitle);
      setEditorValue(template);
      onChange(template);
    } else {
      setEditorValue(value);
    }
  }, [value, selectedLanguage, problemTitle, onChange]);

  const handleEditorChange = (value: string | undefined) => {
    if (value !== undefined) {
      setEditorValue(value);
      onChange(value);
    }
  };

  const handleLanguageChange = (newLanguage: string) => {
    // Update the language in parent component
    setSelectedLanguage(newLanguage);
    
    // Check if user has written substantial code or is using a template
    const isUsingTemplate = !editorValue.trim() || 
      editorValue === generateTemplate(selectedLanguage, problemTitle);
      
    // If user is using a template or hasn't written much, update to the new language template
    if (isUsingTemplate) {
      const newTemplate = generateTemplate(newLanguage, problemTitle);
      setEditorValue(newTemplate);
      onChange(newTemplate);
    }
  };

  const handleRunCode = () => {
    if (onRunCode) {
      setIsRunning(true);
      try {
        // Pass the language with the code
        onRunCode(editorValue);
      } finally {
        setTimeout(() => setIsRunning(false), 1000);
      }
    }
  };

  const handleResetCode = () => {
    const defaultCode = generateTemplate(selectedLanguage, problemTitle);
    setEditorValue(defaultCode);
    onChange(defaultCode);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-48">
            <Label htmlFor="language-select" className="sr-only">
              Programming Language
            </Label>
            <Select value={selectedLanguage} onValueChange={handleLanguageChange}>
              <SelectTrigger id="language-select" className="bg-background h-9">
                <SelectValue placeholder="Select language" />
              </SelectTrigger>
              <SelectContent>
                {languages.map((lang) => (
                  <SelectItem key={lang.value} value={lang.value}>
                    {lang.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {testCases && testCases.length > 0 && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="sm" className="h-9">
                    <Info className="h-4 w-4 mr-2" />
                    Test Cases ({testCases.length})
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="w-80 p-0">
                  <div className="p-3 space-y-2">
                    <h3 className="font-medium">Test Cases</h3>
                    <div className="max-h-60 overflow-y-auto space-y-3">
                      {testCases.map((test, idx) => (
                        <div key={idx} className="border border-gray-700 rounded-md p-2 text-sm bg-gray-900">
                          <div>
                            <span className="font-mono text-gray-400">Input:</span> 
                            <span className="font-mono text-gray-200 ml-2">{test.input || "(no input required)"}</span>
                          </div>
                          <div>
                            <span className="font-mono text-gray-400">Expected:</span> 
                            <span className="font-mono text-gray-200 ml-2">{test.expectedOutput}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleResetCode}
            className="h-9"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Reset
          </Button>
          
          {onRunCode && (
            <Button
              onClick={handleRunCode}
              disabled={isRunning}
              className="purple-gradient h-9"
            >
              <Play className="h-4 w-4 mr-2" />
              {isRunning ? 'Running...' : 'Run Code'}
            </Button>
          )}
        </div>
      </div>

      <div className="border border-gray-700 rounded-md overflow-hidden">
        <Editor
          height={height}
          language={selectedLanguage}
          value={editorValue}
          theme={theme}
          onChange={handleEditorChange}
          options={{
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            fontSize: 14,
            fontFamily: 'JetBrains Mono, Menlo, Monaco, Consolas, monospace',
            tabSize: 2,
            automaticLayout: true,
            wordWrap: 'on',
            renderLineHighlight: 'all',
            padding: { top: 10 },
            formatOnPaste: true,
            formatOnType: true,
          }}
        />
      </div>
    </div>
  );
};

export default CodeEditor; 