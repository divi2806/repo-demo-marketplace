import React from "react";
import { Check } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface SubmissionSuccessDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  email: string;
}

const SubmissionSuccessDialog: React.FC<SubmissionSuccessDialogProps> = ({
  open,
  onOpenChange,
  email,
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-brand-dark-darker border-brand-purple/20 p-4">
        <DialogHeader className="pb-2">
          <DialogTitle className="text-lg flex items-center gap-2">
            <Check className="h-5 w-5 text-green-500" />
            Submission Complete
          </DialogTitle>
          <DialogDescription className="text-gray-400 text-sm">
            Your details have been submitted successfully.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="bg-brand-dark-lighter border border-green-500/20 rounded-lg p-4">
            <div className="flex justify-center mb-3">
              <div className="bg-green-500/20 rounded-full p-2">
                <Check className="h-6 w-6 text-green-400" />
              </div>
            </div>
            
            <h3 className="font-semibold text-center text-green-400 mb-2">
              Details Submitted Successfully
            </h3>
            
            <p className="text-center text-sm text-gray-400 mb-3">
              Your gift card code will be sent to:
            </p>
            
            <div className="flex justify-center items-center gap-2 mb-3">
              <div className="bg-brand-purple/10 px-3 py-1 rounded-md">
                <span className="font-medium text-brand-purple">
                  {email}
                </span>
              </div>
            </div>
          </div>
          
          <div className="p-3 bg-brand-dark-lighter rounded-lg text-sm">
            <h4 className="font-medium text-gray-300 mb-1">What's next?</h4>
            <p className="text-gray-400">
              Our team will process your request and send the gift card code to your email shortly. Please check your inbox (including spam folder) within the next 24-48 hours.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button 
            onClick={() => onOpenChange(false)}
            className="w-full bg-green-600 hover:bg-green-700"
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default SubmissionSuccessDialog; 