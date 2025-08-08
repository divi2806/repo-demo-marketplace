import { useState, useRef, useEffect } from "react";
import { Loader, Send, Bot } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import MainLayout from "@/components/layout/MainLayout";
import { useWeb3 } from "@/contexts/PrivyWeb3Context";
import { generateAIResponse, generateSolanaContract } from "@/services/geminiAI";
import { saveChatMessage, getUserChatHistory, ChatMessage } from "@/services/firebase";
import { updateUserXP } from "@/services/firebase";
import { toast } from "sonner";

// Syntax highlighting functions
const syntaxHighlight = (code: string, language: string) => {
  if (language !== 'rust') return code;
  
  // Rust syntax highlighting
  const keywords = ['fn', 'pub', 'mod', 'struct', 'enum', 'impl', 'use', 'let', 'mut', 'if', 'else', 'for', 'while', 'match', 'return', 'self', 'super', 'static', 'const'];
  const types = ['u8', 'u16', 'u32', 'u64', 'i8', 'i16', 'i32', 'i64', 'f32', 'f64', 'bool', 'char', 'str', 'String', 'Option', 'Result', 'Vec', 'Context'];
  const specials = ['#\\[.*?\\]'];
  const comments = ['//.*'];
  const strings = ['".*?"'];
  const macros = ['\\w+!'];
  
  // Create a map of token types to their CSS classes
  const tokenClasses = {
    keyword: 'text-purple-400',
    type: 'text-yellow-300',
    special: 'text-blue-400',
    comment: 'text-gray-400',
    string: 'text-green-400',
    macro: 'text-red-400',
    punctuation: 'text-gray-300',
    function: 'text-blue-300',
  };
  
  // Helper function to apply highlighting to a specific line with regexes
  const highlightLine = (line: string) => {
    // Store segments to rebuild the line with JSX
    let segments: { text: string; className: string }[] = [{ text: line, className: 'text-gray-200' }];
    
    // Apply highlighting for different token types
    const applyHighlighting = (patterns: string[], className: string) => {
      const regex = new RegExp(`(${patterns.join('|')})`, 'g');
      segments = segments.flatMap(segment => {
        if (!segment.className.includes('text-gray-200')) return [segment]; // Skip already highlighted
        
        const parts = segment.text.split(regex);
        if (parts.length === 1) return [segment]; // No matches
        
        return parts.map((part, i) => {
          if (i % 2 === 1) { // Matched part
            return { text: part, className };
          } else { // Non-matched part
            return { text: part, className: 'text-gray-200' };
          }
        });
      });
    };
    
    // Apply highlighting in order of specificity
    applyHighlighting(comments, tokenClasses.comment);
    applyHighlighting(strings, tokenClasses.string);
    applyHighlighting(specials, tokenClasses.special);
    applyHighlighting(keywords, tokenClasses.keyword);
    applyHighlighting(types, tokenClasses.type);
    applyHighlighting(macros, tokenClasses.macro);
    
    // Functions - match function names in declarations
    const functionRegex = /fn\s+([a-zA-Z_][a-zA-Z0-9_]*)/g;
    let match;
    while ((match = functionRegex.exec(line)) !== null) {
      segments = segments.map(segment => {
        if (segment.text === match[1] && segment.className === 'text-gray-200') {
          return { text: segment.text, className: tokenClasses.function };
        }
        return segment;
      });
    }
    
    // Return JSX elements for the line
    return segments.map((segment, i) => 
      segment.text ? <span key={i} className={segment.className}>{segment.text}</span> : null
    );
  };
  
  // Process code by lines for better performance
  return code.split('\n').map((line, i) => (
    <div key={i} className="whitespace-pre">
      {highlightLine(line)}
    </div>
  ));
};

// Zappy's advanced 3D avatar URL
const ZAPPY_AVATAR_URL = "https://api.dicebear.com/7.x/bottts/svg?seed=zappy&backgroundColor=6366f1";

// Function to parse markdown-style formatting (* for bold and code blocks)
const parseMessageContent = (content) => {
  if (!content) return '';
  
  // First handle code blocks
  if (content.includes("```")) {
    const parts = content.split(/(```(?:rust|javascript|typescript|python|java|c\+\+|c#|go|swift|kotlin)?\n[\s\S]*?```)/g);
    
    return parts.map((part, index) => {
      // Check if this part is a code block
      if (part.startsWith("```") && part.endsWith("```")) {
        // Extract language if specified
        const langMatch = part.match(/```(rust|javascript|typescript|python|java|c\+\+|c#|go|swift|kotlin)?\n/);
        const language = langMatch ? langMatch[1] : '';
        
        // Remove the code fence and language indicator
        let code = part.replace(/```(?:rust|javascript|typescript|python|java|c\+\+|c#|go|swift|kotlin)?\n/, '');
        code = code.substring(0, code.length - 3); // Remove the ending ```
        
        // Return code block with syntax highlighting
        return (
          <div key={index} className="w-full my-3 overflow-hidden rounded-md border border-gray-700">
            <div className="flex items-center justify-between bg-gray-800 px-4 py-2 text-xs text-white">
              <span className="font-semibold">{language || 'code'}</span>
              <button 
                onClick={() => {navigator.clipboard.writeText(code)}}
                className="text-xs text-gray-300 hover:text-white transition"
              >
                Copy
              </button>
            </div>
            <div className="flex bg-[#1e1e1e]">
              {/* Line numbers */}
              <div className="hidden md:block text-right pr-2 py-4 bg-[#252525] text-gray-500 text-xs select-none border-r border-gray-700 min-w-[40px]">
                {code.split('\n').map((_, i) => (
                  <div key={i} className="px-2">
                    {i + 1}
                  </div>
                ))}
              </div>
              {/* Code with syntax highlighting */}
              <pre className="p-4 overflow-x-auto text-sm font-mono flex-1">
                {language === 'rust' ? syntaxHighlight(code, language) : code.split('\n').map((line, i) => (
                  <div key={i} className="whitespace-pre text-gray-200">
                    {line}
                  </div>
                ))}
              </pre>
            </div>
          </div>
        );
      } else if (part.includes("*")) {
        // Handle asterisks for function highlighting in non-code-block parts
        const subParts = part.split(/(\*[^*]+\*)/g);
        
        return (
          <span key={index}>
            {subParts.map((subPart, subIndex) => {
              // Check if this part is surrounded by asterisks (bold/function name)
              if (subPart.startsWith('*') && subPart.endsWith('*')) {
                // Return the part without asterisks and wrapped in <strong> with purple color
                return (
                  <strong 
                    key={subIndex} 
                    className="text-brand-purple"
                  >
                    {subPart.slice(1, -1)}
                  </strong>
                );
              }
              // Return the regular text
              return subPart;
            })}
          </span>
        );
      }
      // Return the regular text if not a code block or doesn't contain asterisks
      return part;
    });
  } else if (content.includes("*")) {
    // If there are no code blocks but there are asterisks, handle them
    const parts = content.split(/(\*[^*]+\*)/g);
    
    return parts.map((part, index) => {
      // Check if this part is surrounded by asterisks (bold)
      if (part.startsWith('*') && part.endsWith('*')) {
        // Return the part without asterisks and wrapped in <strong> with purple color
        return (
          <strong 
            key={index} 
            className="text-brand-purple"
          >
            {part.slice(1, -1)}
          </strong>
        );
      }
      // Return the regular text
      return part;
    });
  }
  
  // If no markdown formatting, return the plain text
  return content;
};

// Helper function to detect if user is requesting a smart contract
const isContractRequest = (message: string): boolean => {
  const message_lower = message.toLowerCase();
  const contractPhrases = [
    /generate.*solana.*contract/i,
    /create.*solana.*contract/i,
    /make.*solana.*contract/i,
    /write.*solana.*contract/i,
    /build.*solana.*contract/i,
    /develop.*solana.*contract/i,
    /code.*solana.*contract/i,
    /smart contract for .+/i,
    /solana program for .+/i
  ];
  
  return contractPhrases.some(phrase => phrase.test(message_lower));
};

const ZappyChat = () => {
  const { user } = useWeb3();
  const [inputMessage, setInputMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [displayedResponseText, setDisplayedResponseText] = useState("");
  const [isFirstLoad, setIsFirstLoad] = useState(true);
  const [interactionCount, setInteractionCount] = useState(0);
  const [currentTypingMessage, setCurrentTypingMessage] = useState<ChatMessage | null>(null);
  const [isGeneratingContract, setIsGeneratingContract] = useState(false);
  
  // Typing animation effect
  useEffect(() => {
    if (!currentTypingMessage || !isTyping) return;
    
    let currentText = currentTypingMessage.content;
    let index = 0;
    
    const typingInterval = setInterval(() => {
      if (index < currentText.length) {
        setDisplayedResponseText(prev => prev + currentText.charAt(index));
        index++;
      } else {
        clearInterval(typingInterval);
        // Only add the message to the messages array after typing is complete
        setMessages(prev => [...prev, currentTypingMessage]);
        setIsTyping(false);
        setCurrentTypingMessage(null);
        setDisplayedResponseText("");
      }
    }, 15); // typing speed
    
    return () => clearInterval(typingInterval);
  }, [currentTypingMessage, isTyping]);
  
  // Scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages, displayedResponseText]);
  
  // Load chat history on first render
  useEffect(() => {
    const loadChatHistory = async () => {
      if (user?.id) {
        setIsLoading(true);
        try {
          const history = await getUserChatHistory(user.id);
          
          if (history.length === 0) {
            // Add welcome message if no chat history
            const welcomeMessage: ChatMessage = {
              userId: user.id,
              sender: "zappy",
              content: "Hello! I'm Zappy, your LokaChaKra AI assistant. I can help you learn about blockchain, get all details you require as a young founder who wants a defined path, LokaChaKra, $LOKA tokens, and guide you through completing tasks to earn rewards. How can I help you today? 🤖✨",
              timestamp: new Date().toISOString()
            };
            
            await saveChatMessage(welcomeMessage);
            setMessages([welcomeMessage]);
          } else {
            setMessages(history);
          }
        } catch (error) {
          console.error("Error loading chat history:", error);
        } finally {
          setIsLoading(false);
          setIsFirstLoad(false);
        }
      }
    };
    
    if (isFirstLoad && user) {
      loadChatHistory();
    }
  }, [user, isFirstLoad]);
  
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Randomly reward active users
  const checkForRandomXP = async () => {
    const newCount = interactionCount + 1;
    setInteractionCount(newCount);
    
    // Random chance to reward XP (roughly 10% chance)
    if (user?.id && Math.random() < 0.1) {
      const xpAmount = Math.floor(Math.random() * 20) + 10; // Random XP between 10-30
      const result = await updateUserXP(user.id, xpAmount);
      
      if (result.success) {
        toast.success(`You earned ${xpAmount} bonus XP for being active!`, {
          description: "Keep chatting with Zappy to learn more."
        });
        
        // Check if user leveled up
        if (result.newLevel > result.oldLevel) {
          // Show level up message in chat
          const levelUpMessage: ChatMessage = {
            userId: user.id,
            sender: "zappy",
            content: `🎉 Congratulations! You've reached Level ${result.newLevel}! Keep going to unlock more features and rewards.`,
            timestamp: new Date().toISOString()
          };
          
          await saveChatMessage(levelUpMessage);
          setMessages(prev => [...prev, levelUpMessage]);
        }
      }
    }
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || isLoading || !user) return;
    
    // Add user message to chat
    const userMessage: ChatMessage = {
      userId: user.id,
      sender: "user",
      content: inputMessage,
      timestamp: new Date().toISOString()
    };
    
    // Save to state and clear input
    setMessages(prev => [...prev, userMessage]);
    setInputMessage("");
    setIsLoading(true);
    
    try {
      // Save user message to Firebase
      await saveChatMessage(userMessage);
      
      // Increment interaction count and check for random XP
      await checkForRandomXP();
      
      // Check if this is a request to generate a smart contract
      const wantsContract = isContractRequest(userMessage.content);
      
      let aiResponseText;
      if (wantsContract) {
        setIsGeneratingContract(true);
        // Show intermediate message that contract is being generated
        const intermediateMessage: ChatMessage = {
          userId: user.id,
          sender: "zappy",
          content: "I'm generating a Solana smart contract for you. This might take a moment as I craft a secure, well-documented contract... ⏳",
          timestamp: new Date().toISOString()
        };
        
        // Add the intermediate message to the messages array and save to Firebase
        setMessages(prev => [...prev, intermediateMessage]);
        await saveChatMessage(intermediateMessage);
        
        // Generate the contract
        aiResponseText = await generateSolanaContract(userMessage.content);
        setIsGeneratingContract(false);
      } else {
        // Get regular AI response
        aiResponseText = await generateAIResponse(inputMessage);
      }
      
      // Create AI message object
      const aiMessage: ChatMessage = {
        userId: user.id,
        sender: "zappy",
        content: aiResponseText,
        timestamp: new Date().toISOString()
      };
      
      // Save to Firebase but don't add to messages array yet
      await saveChatMessage(aiMessage);
      
      // Set current typing message and trigger typing animation
      setCurrentTypingMessage(aiMessage);
      setIsTyping(true);
      
    } catch (error) {
      console.error("Error processing message:", error);
      
      // Fallback response if AI fails
      const fallbackMessage: ChatMessage = {
        userId: user.id,
        sender: "zappy",
        content: "I'm having trouble processing your request right now. Please try again in a moment. If you were asking about LokaChaKra, Solana smart contracts, or $LOKA tokens, I'd be happy to help once my connection is restored! 🔄",
        timestamp: new Date().toISOString()
      };
      
      setMessages(prev => [...prev, fallbackMessage]);
      await saveChatMessage(fallbackMessage);
      
    } finally {
      setIsLoading(false);
      setIsGeneratingContract(false);
    }
  };

  // Handle Enter key press
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <MainLayout>
      <div className="container px-4 mx-auto max-w-5xl py-6">
        <div className="flex flex-col bg-black/20 backdrop-blur-sm border border-brand-purple/20 rounded-lg shadow-lg overflow-hidden h-[85vh] md:h-[88vh]">
          <div className="p-4 bg-brand-dark-lighter border-b border-brand-purple/20 flex items-center space-x-3">
            <Avatar className="h-10 w-10 border-2 border-brand-purple/30">
              <AvatarImage src={ZAPPY_AVATAR_URL} />
              <AvatarFallback className="bg-brand-purple/30">
                <Bot className="h-6 w-6 text-white" />
              </AvatarFallback>
            </Avatar>
            <div>
              <h2 className="font-bold text-lg">Zappy AI</h2>
              <p className="text-sm text-gray-400">Your LokaChaKra Assistant</p>
            </div>
          </div>
          
          {/* Chat messages container */}
          <div 
            ref={chatContainerRef}
            className="flex-1 overflow-y-auto p-4 space-y-4"
          >
            {messages.map((message, index) => (
              <div 
                key={index} 
                className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                <div className={`flex ${message.sender === "user" ? "max-w-[80%] flex-row-reverse" : "max-w-[95%] flex-row"}`}>
                  <Avatar className={`h-8 w-8 ${message.sender === "user" ? "ml-2" : "mr-2"}`}>
                    {message.sender === "user" ? (
                      <>
                        <AvatarImage src={user?.avatarUrl} />
                        <AvatarFallback className="bg-brand-dark-lighter text-white">
                          {user?.username?.charAt(0) || user?.address?.slice(0, 2)}
                        </AvatarFallback>
                      </>
                    ) : (
                      <>
                        <AvatarImage src={ZAPPY_AVATAR_URL} />
                        <AvatarFallback className="bg-brand-purple/30">Z</AvatarFallback>
                      </>
                    )}
                  </Avatar>
                  <div 
                    className={`py-2 px-4 rounded-lg ${
                      message.sender === "user" 
                        ? "bg-brand-purple/80 text-white" 
                        : "bg-brand-dark-lighter/70 border border-brand-purple/20 w-full"
                    }`}
                  >
                    {/* Apply parseMessageContent to render bold text and code blocks */}
                    <div className="whitespace-pre-wrap">{parseMessageContent(message.content)}</div>
                    <p className="text-xs opacity-70 mt-1">
                      {new Date(message.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </p>
                  </div>
                </div>
              </div>
            ))}
            
            {/* Typing animation with markdown parsing */}
            {isTyping && currentTypingMessage && (
              <div className="flex justify-start">
                <div className="flex max-w-[95%] flex-row">
                  <Avatar className="h-8 w-8 mr-2">
                    <AvatarImage src={ZAPPY_AVATAR_URL} />
                    <AvatarFallback className="bg-brand-purple/30">Z</AvatarFallback>
                  </Avatar>
                  <div className="py-2 px-4 rounded-lg bg-brand-dark-lighter/70 border border-brand-purple/20 w-full">
                    <div className="whitespace-pre-wrap">{parseMessageContent(displayedResponseText)}<span className="animate-pulse">▋</span></div>
                    <p className="text-xs opacity-70 mt-1">
                      {new Date(currentTypingMessage.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </p>
                  </div>
                </div>
              </div>
            )}
            
            {/* Loading indicator */}
            {isLoading && !isTyping && (
              <div className="flex justify-center items-center py-2">
                <Loader className="h-5 w-5 animate-spin text-brand-purple" />
                <span className="ml-2 text-sm text-gray-400">
                  {isGeneratingContract 
                    ? "Zappy is generating a Solana smart contract..." 
                    : "Zappy is thinking..."}
                </span>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>
          
          {/* Input area */}
          <div className="p-3 border-t border-brand-purple/20 bg-black/30">
            <div className="flex items-center space-x-2">
              <Input
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={handleKeyPress}
                placeholder="Ask Zappy about LokaChaKra, Solana smart contracts, or $LOKA tokens..."
                className="flex-1"
                disabled={isLoading}
              />
              <Button 
                onClick={sendMessage} 
                disabled={isLoading || !inputMessage.trim()} 
                className="purple-gradient"
              >
                {isLoading ? (
                  <Loader className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
            <div className="mt-2 text-xs text-gray-400 text-center">
              Try asking Zappy to <span className="text-brand-purple">generate a Solana smart contract</span> for your needs
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default ZappyChat;