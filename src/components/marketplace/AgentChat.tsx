import { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader, Send, Bot, Image as ImageIcon, X, FileText } from "lucide-react";
import { Agent } from "@/types";
import { useWeb3 } from "@/contexts/PrivyWeb3Context";
import { generateAgentResponse } from "@/services/aiAgentService";

// Define chat message interface
interface ChatMessage {
  id: string;
  sender: "user" | "agent";
  content: string;
  timestamp: string;
  fileUrl?: string;
  fileName?: string;
  fileType?: "image" | "pdf";
}

// Function to parse markdown-style formatting
const parseMessageContent = (content: string) => {
  if (!content) return '';
  
  // Handle code blocks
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
        code = code.substring(0, code.length - 3);
        
        return (
          <pre key={index} className="bg-gray-800 p-3 rounded-md overflow-x-auto my-2">
            <code className={language ? `language-${language}` : ''}>
              {code}
            </code>
          </pre>
        );
      }
      
      // Handle bold text with asterisks
      const boldParts = part.split(/(\*\*.*?\*\*)/g);
      return (
        <span key={index}>
          {boldParts.map((boldPart, boldIndex) => {
            if (boldPart.startsWith("**") && boldPart.endsWith("**")) {
              const text = boldPart.substring(2, boldPart.length - 2);
              return <strong key={boldIndex}>{text}</strong>;
            }
            return boldPart;
          })}
        </span>
      );
    });
  }
  
  // Handle bold text with asterisks when no code blocks
  const boldParts = content.split(/(\*\*.*?\*\*)/g);
  return (
    <>
      {boldParts.map((part, index) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          const text = part.substring(2, part.length - 2);
          return <strong key={index}>{text}</strong>;
        }
        return part;
      })}
    </>
  );
};

interface AgentChatProps {
  agent: Agent;
  onClose: () => void;
}

const AgentChat: React.FC<AgentChatProps> = ({ agent, onClose }) => {
  const { user } = useWeb3();
  const [inputMessage, setInputMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [displayedResponseText, setDisplayedResponseText] = useState("");
  const [currentTypingMessage, setCurrentTypingMessage] = useState<ChatMessage | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const [fileType, setFileType] = useState<"image" | "pdf" | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  
  // Add welcome message when component mounts
  useEffect(() => {
    const welcomeMessage: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
      sender: "agent",
      content: `Hello! I'm ${agent.name}, your AI assistant for ${agent.category}. How can I help you today?`,
      timestamp: new Date().toISOString()
    };
    
    setMessages([welcomeMessage]);
  }, [agent]);
  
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
  
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };
  
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, type: "image" | "pdf") => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setFileType(type);
      
      // Create preview URL
      const reader = new FileReader();
      reader.onloadend = () => {
        setFilePreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };
  
  const clearSelectedFile = () => {
    setSelectedFile(null);
    setFilePreviewUrl(null);
    setFileType(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    if (pdfInputRef.current) {
      pdfInputRef.current.value = '';
    }
  };
  
  const sendMessage = async () => {
    if ((!inputMessage.trim() && !selectedFile) || isLoading) return;
    
    // Create a unique ID for the message
    const messageId = `msg-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`;
    
    // Add user message to chat
    const userMessage: ChatMessage = {
      id: messageId,
      sender: "user",
      content: inputMessage,
      timestamp: new Date().toISOString(),
      fileUrl: filePreviewUrl || undefined,
      fileName: selectedFile?.name,
      fileType: fileType || undefined
    };
    
    // Save to state and clear input
    setMessages(prev => [...prev, userMessage]);
    setInputMessage("");
    setIsLoading(true);
    
    // Clear selected file
    const fileToSend = selectedFile;
    const currentFileType = fileType;
    clearSelectedFile();
    
    try {
      // Get AI response
      const aiResponseText = await generateAgentResponse(
        inputMessage, 
        agent.category,
        fileToSend || undefined,
        currentFileType || undefined
      );
      
      // Create AI message object
      const aiMessage: ChatMessage = {
        id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
        sender: "agent",
        content: aiResponseText,
        timestamp: new Date().toISOString()
      };
      
      // Set current typing message and trigger typing animation
      setCurrentTypingMessage(aiMessage);
      setIsTyping(true);
      
    } catch (error) {
      console.error("Error processing message:", error);
      
      // Fallback response if AI fails
      const fallbackMessage: ChatMessage = {
        id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
        sender: "agent",
        content: "I'm having trouble processing your request right now. Please try again in a moment.",
        timestamp: new Date().toISOString()
      };
      
      setMessages(prev => [...prev, fallbackMessage]);
      
    } finally {
      setIsLoading(false);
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
    <div className="flex flex-col bg-black/20 backdrop-blur-sm border border-brand-purple/20 rounded-lg shadow-lg overflow-hidden h-full">
      <div className="p-4 bg-brand-dark-lighter border-b border-brand-purple/20 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Avatar className="h-10 w-10 border-2 border-brand-purple/30">
            <AvatarImage src={agent.imageUrl} />
            <AvatarFallback className="bg-brand-purple/30">
              <Bot className="h-6 w-6 text-white" />
            </AvatarFallback>
          </Avatar>
          <div>
            <h2 className="font-bold text-lg">{agent.name}</h2>
            <p className="text-sm text-gray-400">{agent.category} Specialist</p>
          </div>
        </div>
        <Button 
          variant="ghost" 
          size="sm" 
          className="text-gray-400 hover:text-white"
          onClick={onClose}
        >
          Close
        </Button>
      </div>
      
      {/* Chat messages container */}
      <div 
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto p-4 space-y-4 bg-gradient-to-b from-gray-900/50 to-black/50"
      >
        {messages.map((message) => (
          <div 
            key={message.id} 
            className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"}`}
          >
            <div className={`flex ${message.sender === "user" ? "max-w-[80%] flex-row-reverse" : "max-w-[95%] flex-row"}`}>
              <Avatar className={`h-8 w-8 ${message.sender === "user" ? "ml-2" : "mr-2"}`}>
                {message.sender === "user" ? (
                  <>
                    <AvatarImage src={user?.avatarUrl} />
                    <AvatarFallback className="bg-brand-dark-lighter text-white">
                      {user?.username?.charAt(0) || user?.address?.slice(0, 2) || "U"}
                    </AvatarFallback>
                  </>
                ) : (
                  <>
                    <AvatarImage src={agent.imageUrl} />
                    <AvatarFallback className="bg-brand-purple/30">
                      {agent.name.charAt(0)}
                    </AvatarFallback>
                  </>
                )}
              </Avatar>
              <div 
                className={`py-2 px-4 rounded-lg ${
                  message.sender === "user" 
                    ? "bg-brand-purple/80 text-white shadow-md" 
                    : "bg-brand-dark-lighter/70 border border-brand-purple/20 w-full shadow-md"
                }`}
              >
                {/* Display file if present */}
                {message.fileUrl && (
                  <div className="mb-2">
                    {message.fileType === "image" ? (
                      <img 
                        src={message.fileUrl} 
                        alt="User uploaded" 
                        className="max-h-60 rounded-md"
                      />
                    ) : message.fileType === "pdf" && (
                      <div className="flex items-center gap-2 p-2 bg-gray-800/50 rounded-md">
                        <FileText className="h-5 w-5 text-red-400" />
                        <span className="text-sm truncate">
                          {message.fileName || "Document.pdf"}
                        </span>
                      </div>
                    )}
                  </div>
                )}
                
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
                <AvatarImage src={agent.imageUrl} />
                <AvatarFallback className="bg-brand-purple/30">
                  {agent.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div className="py-2 px-4 rounded-lg bg-brand-dark-lighter/70 border border-brand-purple/20 w-full shadow-md">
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
              {agent.name} is thinking...
            </span>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>
      
      {/* Input area */}
      <div className="p-3 border-t border-brand-purple/20 bg-black/30">
        {/* File preview */}
        {filePreviewUrl && (
          <div className="mb-2 relative inline-block">
            {fileType === "image" ? (
              <img 
                src={filePreviewUrl} 
                alt="Preview" 
                className="h-16 rounded-md border border-brand-purple/30" 
              />
            ) : (
              <div className="h-16 px-3 flex items-center gap-2 rounded-md border border-brand-purple/30 bg-gray-800/50">
                <FileText className="h-5 w-5 text-red-400" />
                <span className="text-sm truncate max-w-[150px]">
                  {selectedFile?.name || "Document.pdf"}
                </span>
              </div>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-black/70 hover:bg-black"
              onClick={clearSelectedFile}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        )}
        
        <div className="flex items-center space-x-2">
          {/* Image upload button */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-gray-400 hover:text-white"
            onClick={() => fileInputRef.current?.click()}
            disabled={isLoading || !!selectedFile}
            title="Upload image"
          >
            <ImageIcon className="h-5 w-5" />
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFileSelect(e, "image")}
              disabled={isLoading || !!selectedFile}
            />
          </Button>
          
          {/* PDF upload button */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-gray-400 hover:text-white"
            onClick={() => pdfInputRef.current?.click()}
            disabled={isLoading || !!selectedFile}
            title="Upload PDF"
          >
            <FileText className="h-5 w-5" />
            <input
              ref={pdfInputRef}
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => handleFileSelect(e, "pdf")}
              disabled={isLoading || !!selectedFile}
            />
          </Button>
          
          <Input
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder={`Ask ${agent.name} about ${agent.category}...`}
            className="flex-1 bg-gray-800/50 border-gray-700"
            disabled={isLoading}
          />
          
          <Button 
            onClick={sendMessage} 
            disabled={isLoading || (!inputMessage.trim() && !selectedFile)} 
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
          {agent.agentType === 'ai' && `${agent.name} specializes in ${agent.category}. You can upload images or PDFs for analysis.`}
        </div>
      </div>
    </div>
  );
};

export default AgentChat; 
