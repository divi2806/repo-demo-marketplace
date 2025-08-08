import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { X } from "lucide-react";

export interface Judge {
  name: string;
  avatar: string;
  role: string;
}

interface JudgeInputProps {
  index: number;
  judge: Judge;
  canRemove: boolean;
  onRemove: (index: number) => void;
  onChange: (index: number, field: keyof Judge, value: string) => void;
}

const JudgeInput = ({ 
  index, 
  judge, 
  canRemove, 
  onRemove, 
  onChange 
}: JudgeInputProps) => {
  return (
    <div className="grid grid-cols-1 gap-3 bg-brand-dark-lighter p-3 rounded-lg">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium">Judge {index + 1}</h4>
        {canRemove && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 text-gray-400 hover:text-white"
            onClick={() => onRemove(index)}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>
      
      <div className="flex items-center gap-3">
        <Avatar className="h-12 w-12 border-2 border-brand-purple/20">
          <AvatarImage src={judge.avatar} />
          <AvatarFallback className="bg-brand-purple/20 text-brand-purple">
            {judge.name ? judge.name.charAt(0).toUpperCase() : 'J'}
          </AvatarFallback>
        </Avatar>
        
        <div className="grid grid-cols-1 gap-1 flex-1">
          <Input
            placeholder="Judge Name"
            value={judge.name}
            onChange={(e) => onChange(index, 'name', e.target.value)}
            className="border-brand-purple/30 focus-visible:ring-brand-purple"
          />
          
          <Input
            placeholder="Role (e.g. Lead Judge, Technical Expert)"
            value={judge.role}
            onChange={(e) => onChange(index, 'role', e.target.value)}
            className="border-brand-purple/30 focus-visible:ring-brand-purple"
          />
        </div>
      </div>
    </div>
  );
};

export default JudgeInput; 