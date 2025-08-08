import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { DatePicker } from "@/components/ui/date-picker";
import { AlertCircle, Award, UserPlus } from "lucide-react";
import JudgeInput, { Judge } from "./JudgeInput";
import { Contest } from "@/services/ContestService";

export type ContestForm = Omit<Contest, "id" | "participants">;

interface CreateContestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tokenBalance: string;
  contestForm: ContestForm;
  endDate: Date | undefined;
  judges: Judge[];
  insufficientFunds: boolean;
  creating: boolean;
  confirmingPayment: boolean;
  onInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onSelectChange: (name: string, value: string) => void;
  onDateChange: (date: Date | undefined) => void;
  onFeaturedChange: (checked: boolean) => void;
  onAddJudge: () => void;
  onRemoveJudge: (index: number) => void;
  onJudgeChange: (index: number, field: keyof Judge, value: string) => void;
  onCreateContest: () => void;
}

const CreateContestDialog = ({
  open,
  onOpenChange,
  tokenBalance,
  contestForm,
  endDate,
  judges,
  insufficientFunds,
  creating,
  confirmingPayment,
  onInputChange,
  onSelectChange,
  onDateChange,
  onFeaturedChange,
  onAddJudge,
  onRemoveJudge,
  onJudgeChange,
  onCreateContest
}: CreateContestDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[650px] max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Create a New Contest</DialogTitle>
          <DialogDescription>
            Fill in the details for your new contest
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="h-[60vh] pr-4">
          <div className="grid gap-5 py-4">
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <h3 className="font-semibold">Contest Details</h3>
                <p className="text-sm text-gray-400">Basic information about your contest</p>
              </div>
              <div className="bg-brand-purple/10 px-3 py-1.5 rounded text-sm flex items-center">
                <span className="text-brand-purple mr-2">Current Balance:</span>
                <span className="font-semibold">{tokenBalance} TASK</span>
              </div>
            </div>
            
            <div className="grid grid-cols-1 gap-2">
              <Label htmlFor="title">Contest Title</Label>
              <Input
                id="title"
                name="title"
                value={contestForm.title}
                onChange={onInputChange}
                placeholder="Enter a compelling title for your contest"
                className="border-brand-purple/30 focus-visible:ring-brand-purple"
              />
            </div>
            
            <div className="grid grid-cols-1 gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                name="description"
                value={contestForm.description}
                onChange={onInputChange}
                placeholder="Describe what your contest is about"
                rows={3}
                className="border-brand-purple/30 focus-visible:ring-brand-purple"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="grid grid-cols-1 gap-2">
                <Label htmlFor="category">Category</Label>
                <Select
                  value={contestForm.category}
                  onValueChange={(value) => onSelectChange("category", value)}
                >
                  <SelectTrigger className="border-brand-purple/30 focus-visible:ring-brand-purple">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="coding">Coding</SelectItem>
                    <SelectItem value="finance">Finance</SelectItem>
                    <SelectItem value="productivity">Productivity</SelectItem>
                    <SelectItem value="learning">Learning</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="grid grid-cols-1 gap-2">
                <Label htmlFor="difficulty">Difficulty</Label>
                <Select
                  value={contestForm.difficulty || "medium"}
                  onValueChange={(value) => onSelectChange("difficulty", value)}
                >
                  <SelectTrigger className="border-brand-purple/30 focus-visible:ring-brand-purple">
                    <SelectValue placeholder="Select difficulty" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="easy">Easy</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="hard">Hard</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="grid grid-cols-1 gap-2">
              <Label htmlFor="contestType">Contest Type</Label>
              <Select
                value={contestForm.contestType || "other"}
                onValueChange={(value) => onSelectChange("contestType", value as "coding" | "video" | "other")}
              >
                <SelectTrigger className="border-brand-purple/30 focus-visible:ring-brand-purple">
                  <SelectValue placeholder="Select contest type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="coding">Coding Quiz</SelectItem>
                  <SelectItem value="video">Video Quiz</SelectItem>
                  <SelectItem value="other">Other (Standard)</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-400 mt-1">
                {contestForm.contestType === "coding" && "Participants will take a timed coding quiz related to your theme"}
                {contestForm.contestType === "video" && "Participants will take a timed video-based quiz related to your theme"}
                {contestForm.contestType === "other" && "Standard contest with manual judging"}
              </p>
            </div>
            
            {(contestForm.contestType === "coding" || contestForm.contestType === "video") && (
              <div className="grid grid-cols-1 gap-2">
                <Label htmlFor="theme">Quiz Theme</Label>
                <Input
                  id="theme"
                  name="theme"
                  value={contestForm.theme || ""}
                  onChange={onInputChange}
                  placeholder={contestForm.contestType === "coding" ? "e.g., JavaScript Algorithms, React Hooks, Python Data Structures" : "e.g., Web3 Basics, Blockchain Technology, DeFi Concepts"}
                  className="border-brand-purple/30 focus-visible:ring-brand-purple"
                />
                <p className="text-xs text-gray-400 mt-1">
                  The theme will be used to generate quiz questions for participants
                </p>
              </div>
            )}
            
            <div className="grid grid-cols-2 gap-4">
              <div className="grid grid-cols-1 gap-2">
                <Label htmlFor="entryFee">Entry Fee (TASK tokens)</Label>
                <Input
                  id="entryFee"
                  name="entryFee"
                  type="number"
                  value={contestForm.entryFee}
                  onChange={onInputChange}
                  min={0}
                  className="border-brand-purple/30 focus-visible:ring-brand-purple"
                />
              </div>
              
              <div className="grid grid-cols-1 gap-2">
                <Label htmlFor="prizePool" className="flex items-center">
                  Prize Pool (TASK tokens)
                  {insufficientFunds && (
                    <span className="ml-2 text-red-500 text-xs flex items-center">
                      <AlertCircle className="h-3 w-3 mr-1" /> Insufficient balance
                    </span>
                  )}
                </Label>
                <Input
                  id="prizePool"
                  name="prizePool"
                  type="number"
                  value={contestForm.prizePool}
                  onChange={onInputChange}
                  min={0}
                  className={`border-brand-purple/30 focus-visible:ring-brand-purple ${insufficientFunds ? 'border-red-500' : ''}`}
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 gap-2">
              <Label htmlFor="endDate">End Date</Label>
              <DatePicker
                date={endDate}
                setDate={onDateChange}
                placeholder="Select end date"
                className="border-brand-purple/30 focus-visible:ring-brand-purple"
              />
            </div>
            
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="featured" 
                checked={contestForm.featured}
                onCheckedChange={(checked) => onFeaturedChange(!!checked)}
              />
              <Label htmlFor="featured" className="text-sm font-normal cursor-pointer">
                Feature this contest (highlighted on contests page)
              </Label>
            </div>
            
            <div className="my-2 border-t border-gray-800"></div>
            
            <div className="space-y-1">
              <h3 className="font-semibold">Judges</h3>
              <p className="text-sm text-gray-400">Add judges to evaluate contest submissions</p>
            </div>
            
            {judges.map((judge, index) => (
              <JudgeInput 
                key={index}
                index={index}
                judge={judge}
                canRemove={judges.length > 1}
                onRemove={onRemoveJudge}
                onChange={onJudgeChange}
              />
            ))}
            
            {judges.length < 3 && (
              <Button
                variant="outline"
                className="border-dashed border-brand-purple/30 text-brand-purple hover:bg-brand-purple/5"
                onClick={onAddJudge}
              >
                <UserPlus className="mr-2 h-4 w-4" />
                Add Judge
              </Button>
            )}
            
            <div className="my-2 border-t border-gray-800"></div>
            
            <div className="space-y-1">
              <h3 className="font-semibold">Additional Information</h3>
              <p className="text-sm text-gray-400">Help contestants understand your requirements</p>
            </div>
            
            <div className="grid grid-cols-1 gap-2">
              <Label htmlFor="instructions">Contest Instructions</Label>
              <Textarea
                id="instructions"
                name="instructions"
                value={contestForm.instructions || ""}
                onChange={onInputChange}
                placeholder="Detailed instructions for contestants"
                rows={3}
                className="border-brand-purple/30 focus-visible:ring-brand-purple"
              />
            </div>
            
            <div className="grid grid-cols-1 gap-2">
              <Label htmlFor="requirements">Requirements</Label>
              <Textarea
                id="requirements"
                name="requirements"
                value={contestForm.requirements || ""}
                onChange={onInputChange}
                placeholder="Specific requirements for submissions"
                rows={3}
                className="border-brand-purple/30 focus-visible:ring-brand-purple"
              />
            </div>
          </div>
        </ScrollArea>
        
        <DialogFooter className="pt-2 gap-2">
          <Button 
            variant="outline" 
            onClick={() => onOpenChange(false)}
            className="border-brand-purple/30 hover:bg-brand-purple/10 text-gray-400 hover:text-white"
          >
            Cancel
          </Button>
          <Button 
            className="purple-gradient" 
            onClick={onCreateContest}
            disabled={creating || insufficientFunds || confirmingPayment}
          >
            {creating ? (
              <>Creating...</>
            ) : confirmingPayment ? (
              <>Allocating Tokens...</>
            ) : (
              <>
                <Award className="mr-2 h-4 w-4" />
                Create Contest
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CreateContestDialog; 