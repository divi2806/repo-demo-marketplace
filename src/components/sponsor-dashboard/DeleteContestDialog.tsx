import React from "react";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Contest } from "@/services/ContestService";

interface DeleteContestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contest: Contest | null;
  onDelete: () => void;
  deleting: boolean;
}

const DeleteContestDialog = ({ 
  open, 
  onOpenChange, 
  contest, 
  onDelete, 
  deleting 
}: DeleteContestDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[450px] p-0 overflow-hidden">
        <div className="p-6">
          <h2 className="text-xl font-bold mb-4">Delete Contest</h2>
          <p className="text-gray-400 mb-4">
            Are you sure you want to delete the contest "{contest?.title}"? This action cannot be undone.
          </p>
          <p className="text-gray-400 mb-4">
            Note: Any participants who have already entered will not have their entry fees refunded.
          </p>
          <p className="text-gray-400 mb-4 text-sm italic">
            Only the original creator of a contest can delete it.
          </p>
          
          <div className="flex justify-end space-x-4">
            <Button 
              variant="outline" 
              onClick={() => onOpenChange(false)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              className="bg-red-600 hover:bg-red-700"
              onClick={onDelete}
              disabled={deleting}
            >
              {deleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete Contest"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DeleteContestDialog; 