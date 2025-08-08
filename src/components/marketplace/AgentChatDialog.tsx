import { useState } from "react";
import { Agent } from "@/types";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import AgentChat from "./AgentChat";

interface AgentChatDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  agent: Agent;
}

const AgentChatDialog: React.FC<AgentChatDialogProps> = ({
  open,
  onOpenChange,
  agent,
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] w-[1200px] h-[90vh] p-0 bg-transparent border-none shadow-xl">
        {open && <AgentChat agent={agent} onClose={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
};

export default AgentChatDialog; 
