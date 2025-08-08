import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CheckCircle2, ArrowRight, Award, PieChart, Users, Gift, CreditCard } from "lucide-react";

interface SponsorOnboardingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SponsorOnboardingModal: React.FC<SponsorOnboardingModalProps> = ({ open, onOpenChange }) => {
  const [step, setStep] = useState(0);
  
  const steps = [
    {
      title: "Welcome to LokaChaKra! 🎉",
      icon: <Award className="h-10 w-10 text-amber-500" />,
      content: (
        <div className="space-y-4">
          <p>LokaChaKra allows you to sponsor educational content and connect with talent while promoting blockchain adoption.</p>
        </div>
      )
    },
    {
      title: "Your Sponsor Dashboard",
      icon: <PieChart className="h-10 w-10 text-blue-500" />,
      content: (
        <>
          <p className="mb-2">As a sponsor, you have access to special features:</p>
          <ul className="space-y-2 mb-2 text-left">
            <li className="flex items-start gap-2">
              <div className="mt-1 w-5 h-5 rounded-md bg-blue-500/20 flex items-center justify-center">
                <PieChart className="h-3 w-3 text-blue-500" />
              </div>
              <div>
                <span className="font-medium">Analytics Dashboard</span>: Track engagement with your sponsored content
              </div>
            </li>
            <li className="flex items-start gap-2">
              <div className="mt-1 w-5 h-5 rounded-md bg-green-500/20 flex items-center justify-center">
                <Gift className="h-3 w-3 text-green-500" />
              </div>
              <div>
                <span className="font-medium">Sponsor Tasks</span>: Create educational tasks aligned with your organization
              </div>
            </li>
            <li className="flex items-start gap-2">
              <div className="mt-1 w-5 h-5 rounded-md bg-purple-500/20 flex items-center justify-center">
                <Users className="h-3 w-3 text-purple-500" />
              </div>
              <div>
                <span className="font-medium">Talent Connection</span>: Connect with top performers on your tasks
              </div>
            </li>
          </ul>
        </>
      )
    },
    {
      title: "Creating Sponsored Tasks",
      icon: <Gift className="h-10 w-10 text-green-500" />,
      content: (
        <>
          <p className="mb-2">Create tasks that highlight your platform or technology:</p>
          <ul className="space-y-2 text-left">
            <li>Click <span className="text-green-500 font-medium">Create Sponsored Task</span> in your dashboard</li>
            <li>Upload educational videos or link to your course content</li>
            <li>Set token rewards for completion (funded from your sponsor wallet)</li>
            <li>Track engagement and completions in real-time</li>
          </ul>
        </>
      )
    },
    {
      title: "Connecting with Talent",
      icon: <Users className="h-10 w-10 text-purple-500" />,
      content: (
        <>
          <p className="mb-2">LokaChaKra helps you identify and connect with promising talent:</p>
          <ul className="space-y-2 text-left">
            <li>View leaderboards of top performers on your sponsored tasks</li>
            <li>Access detailed analytics on task completion and engagement</li>
            <li>Send direct outreach messages to high-performing members</li>
            <li>Offer special opportunities to standout participants</li>
          </ul>
        </>
      )
    },
    {
      title: "Managing Your Sponsor Funds",
      icon: <CreditCard className="h-10 w-10 text-amber-500" />,
      content: (
        <>
          <p className="mb-2">As a sponsor, you can manage your token allocation:</p>
          <ul className="space-y-2 text-left">
                          <li>Your sponsor account starts with <span className="text-amber-500 font-medium">50 $LOKA tokens</span></li>
            <li>Add more tokens to your sponsor wallet anytime</li>
            <li>Track token distribution across all your sponsored tasks</li>
            <li>Adjust reward levels based on engagement metrics</li>
          </ul>
        </>
      )
    },
    {
      title: "Ready to Sponsor Learning!",
      icon: <CheckCircle2 className="h-10 w-10 text-green-500" />,
      content: (
        <>
          <p className="mb-2">You're all set to start sponsoring educational content on LokaChaKra!</p>
          <p className="text-sm text-gray-400">
            Need help? Contact our sponsor success team at sponsors@lokachakra.io
          </p>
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
      <DialogContent className="glass-card border-amber-500/20 max-w-md mx-auto">
        <DialogHeader>
          <DialogTitle className="text-center flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-amber-500/10 flex items-center justify-center">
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
                  index === step ? 'bg-amber-500' : 'bg-gray-600'
                }`}
              />
            ))}
          </div>
          
          <Button 
            className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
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

export default SponsorOnboardingModal; 