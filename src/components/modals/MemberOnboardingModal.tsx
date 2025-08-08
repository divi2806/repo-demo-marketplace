import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CheckCircle2, ArrowRight, Award, Play, Code, BookOpen, Search } from "lucide-react";

interface MemberOnboardingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const MemberOnboardingModal: React.FC<MemberOnboardingModalProps> = ({ open, onOpenChange }) => {
  const [step, setStep] = useState(0);
  
  const steps = [
    {
      title: "Welcome to LokaChaKra! 🎉",
      icon: <Award className="h-10 w-10 text-brand-purple" />,
      content: (
        <div className="space-y-4">
          <p>LokaChaKra rewards you with real tokens for completing educational tasks and upskilling yourself.</p>
        </div>
      )
    },
    {
      title: "Complete Tasks & Earn",
      icon: <CheckCircle2 className="h-10 w-10 text-green-500" />,
      content: (
        <>
          <p className="mb-2">Your dashboard shows all available tasks:</p>
          <ul className="space-y-2 mb-2">
            <li className="flex items-start gap-2">
              <div className="mt-1 w-5 h-5 rounded-md bg-red-500/20 flex items-center justify-center">
                <Play className="h-3 w-3 text-red-500" />
              </div>
              <div>
                <span className="font-medium">Video Tasks</span>: Watch educational videos and take quizzes
              </div>
            </li>
            <li className="flex items-start gap-2">
              <div className="mt-1 w-5 h-5 rounded-md bg-blue-500/20 flex items-center justify-center">
                <Code className="h-3 w-3 text-blue-500" />
              </div>
              <div>
                <span className="font-medium">LeetCode Tasks</span>: Solve coding problems and verify your solutions
              </div>
            </li>
            <li className="flex items-start gap-2">
              <div className="mt-1 w-5 h-5 rounded-md bg-green-500/20 flex items-center justify-center">
                <BookOpen className="h-3 w-3 text-green-500" />
              </div>
              <div>
                <span className="font-medium">Course Tasks</span>: Complete courses and demonstrate your knowledge
              </div>
            </li>
          </ul>
        </>
      )
    },
    {
      title: "Level Up & Unlock Benefits",
      icon: <Award className="h-10 w-10 text-yellow-400" />,
      content: (
        <>
          <p className="mb-2">As you complete tasks and earn XP, you'll level up:</p>
          <ul className="space-y-2">
                          <li>Each level earns you <span className="text-yellow-400 font-medium">5 $LOKA tokens</span></li>
            <li>Reach milestone levels (5, 10, 20, 50) to unlock special badges</li>
            <li>Higher levels unlock additional features and benefits</li>
            <li>Share your achievements on social media for bonus tokens</li>
          </ul>
        </>
      )
    },
    {
      title: "Verify Your LeetCode",
      icon: <Search className="h-10 w-10 text-blue-400" />,
      content: (
        <>
          <p className="mb-2">Connect your LeetCode account to unlock additional benefits:</p>
          <ul className="space-y-2">
            <li>Click <span className="text-yellow-400 font-medium">Verify LeetCode</span> in your dashboard</li>
            <li>Add the verification token to your LeetCode profile bio</li>
            <li>Submit your LeetCode username for verification</li>
            <li>Earn additional tokens and XP for your LeetCode solutions</li>
          </ul>
        </>
      )
    },
    {
      title: "Ready to Get Started!",
      icon: <CheckCircle2 className="h-10 w-10 text-green-500" />,
      content: (
        <>
          <p className="mb-2">You're all set to start earning on TaskFi!</p>
          <p className="mb-4">Your journey begins with <span className="text-brand-purple font-medium">200 $LOKA tokens</span> already in your wallet.</p>
          <p className="text-sm text-gray-400">Tip: Complete daily logins to earn streak bonuses and extra tokens.</p>
        </>
      )
    }
  ];
  
  const currentStep = steps[step];
  
  const handleNext = () => {
    if (step < steps.length - 1) {
      setStep(step + 1);
    } else {
      onOpenChange(false);
      setStep(0);
    }
  };
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-card border-brand-purple/20 max-w-md mx-auto">
        <DialogHeader>
          <DialogTitle className="text-center flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-brand-purple/10 flex items-center justify-center">
              {currentStep.icon}
            </div>
            <span>{currentStep.title}</span>
          </DialogTitle>
        </DialogHeader>
        
        <div className="py-4 text-center">
          {currentStep.content}
        </div>
        
        <div className="flex items-center justify-between">
          <div className="flex gap-1">
            {steps.map((_, index) => (
              <div 
                key={index} 
                className={`w-2 h-2 rounded-full ${
                  index === step ? 'bg-brand-purple' : 'bg-gray-600'
                }`}
              />
            ))}
          </div>
          
          <Button 
            className="purple-gradient"
            onClick={handleNext}
          >
            {step < steps.length - 1 ? (
              <>
                Next
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            ) : (
              "Get Started"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default MemberOnboardingModal; 