import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { DatePicker } from "@/components/ui/date-picker";
import { Save, X, Loader2, PenSquare, CalendarIcon } from "lucide-react";
import JudgeInput, { Judge } from "./JudgeInput";
import { Contest } from "@/services/ContestService";
import { ContestForm } from "./CreateContestDialog";
import { format } from "date-fns";

interface EditContestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contest: Contest | null;
  onSaveChanges: (updatedContest: Partial<Contest>) => Promise<void>;
  updating: boolean;
}

const EditContestDialog = ({
  open,
  onOpenChange,
  contest,
  onSaveChanges,
  updating
}: EditContestDialogProps) => {
  // Local state for the form
  const [editForm, setEditForm] = useState<Partial<ContestForm>>({});
  const [judges, setJudges] = useState<Judge[]>([{ name: "", avatar: "", role: "" }]);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  
  // Initialize form with contest data when opened
  useEffect(() => {
    if (contest) {
      setEditForm({
        title: contest.title,
        description: contest.description,
        category: contest.category,
        difficulty: contest.difficulty || "medium",
        instructions: contest.instructions || "",
        requirements: contest.requirements || "",
        contestType: contest.contestType || "other",
        theme: contest.theme || ""
      });
      
      // Set judges
      if (contest.judges && contest.judges.length > 0) {
        setJudges(contest.judges);
      } else {
        setJudges([{ name: "", avatar: "", role: "" }]);
      }
      
      // Set end date
      if (contest.endDate) {
        setEndDate(new Date(contest.endDate));
      }
    }
  }, [contest, open]);
  
  // Handle form input changes
  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setEditForm(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  // Handle select input changes
  const handleSelectChange = (name: string, value: string) => {
    setEditForm(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  // Handle date changes
  const handleDateChange = (date: Date | undefined) => {
    setEndDate(date);
    if (date) {
      setEditForm(prev => ({
        ...prev,
        endDate: date.toISOString()
      }));
    }
  };
  
  // Handle adding a judge
  const addJudge = () => {
    if (judges.length < 3) {
      setJudges([...judges, { name: "", avatar: "", role: "" }]);
    }
  };
  
  // Handle removing a judge
  const removeJudge = (index: number) => {
    if (judges.length > 1) {
      const updatedJudges = [...judges];
      updatedJudges.splice(index, 1);
      setJudges(updatedJudges);
    }
  };
  
  // Handle judge input changes
  const handleJudgeChange = (index: number, field: keyof Judge, value: string) => {
    const updatedJudges = [...judges];
    updatedJudges[index] = { 
      ...updatedJudges[index], 
      [field]: value,
      ...(field === 'name' && !updatedJudges[index].avatar && value 
        ? { avatar: `https://api.dicebear.com/6.x/avataaars/svg?seed=${value.replace(/\s+/g, '')}${Math.floor(Math.random() * 1000)}` } 
        : {})
    };
    setJudges(updatedJudges);
  };
  
  // Handle form submission
  const handleSubmit = async () => {
    if (!contest) return;
    
    // Process judges data
    const processedJudges = judges
      .filter(judge => judge.name.trim() !== '')
      .map(judge => ({
        name: judge.name,
        avatar: judge.avatar || `https://api.dicebear.com/6.x/avataaars/svg?seed=${judge.name.replace(/\s+/g, '')}`,
        role: judge.role || "Judge"
      }));
    
    // Create updated contest object
    const updatedContest = {
      ...editForm,
      judges: processedJudges
    };
    
    await onSaveChanges(updatedContest);
  };
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[650px] max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center">
            <PenSquare className="h-5 w-5 mr-2 text-brand-purple" />
            Edit Contest
          </DialogTitle>
          <DialogDescription>
            Update the details of your contest
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="h-[60vh] pr-4">
          <div className="grid gap-5 py-4">
            <div className="grid grid-cols-1 gap-2">
              <Label htmlFor="title">Contest Title</Label>
              <Input
                id="title"
                name="title"
                value={editForm.title || ""}
                onChange={handleInputChange}
                placeholder="Enter a compelling title for your contest"
                className="border-brand-purple/30 focus-visible:ring-brand-purple"
              />
            </div>
            
            <div className="grid grid-cols-1 gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                name="description"
                value={editForm.description || ""}
                onChange={handleInputChange}
                placeholder="Describe what your contest is about"
                rows={3}
                className="border-brand-purple/30 focus-visible:ring-brand-purple"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="grid grid-cols-1 gap-2">
                <Label htmlFor="category">Category</Label>
                <Select
                  value={editForm.category || "coding"}
                  onValueChange={(value) => handleSelectChange("category", value)}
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
                  value={editForm.difficulty || "medium"}
                  onValueChange={(value) => handleSelectChange("difficulty", value)}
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
                value={editForm.contestType || "other"}
                onValueChange={(value) => handleSelectChange("contestType", value as "coding" | "video" | "other")}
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
            </div>
            
            {(editForm.contestType === "coding" || editForm.contestType === "video") && (
              <div className="grid grid-cols-1 gap-2">
                <Label htmlFor="theme">Quiz Theme</Label>
                <Input
                  id="theme"
                  name="theme"
                  value={editForm.theme || ""}
                  onChange={handleInputChange}
                  placeholder="Enter the theme for your quiz"
                  className="border-brand-purple/30 focus-visible:ring-brand-purple"
                />
              </div>
            )}
            
            <div className="grid grid-cols-1 gap-2">
              <Label htmlFor="endDate">End Date</Label>
              {new Date(contest?.endDate || "") < new Date() ? (
                <div className="text-gray-400 border border-gray-700 rounded-md px-4 py-2">
                  <CalendarIcon className="mr-2 h-4 w-4 inline-block" />
                  {endDate ? format(endDate, "PPP") : "Contest has ended"}
                </div>
              ) : (
                <DatePicker
                  date={endDate}
                  setDate={handleDateChange}
                  className="border-brand-purple/30 focus-visible:ring-brand-purple"
                />
              )}
              {new Date(contest?.endDate || "") < new Date() && (
                <p className="text-xs text-amber-500 mt-1">
                  This contest has already ended. You cannot change the end date.
                </p>
              )}
            </div>
            
            <div className="grid grid-cols-1 gap-2">
              <Label htmlFor="instructions">Instructions (Optional)</Label>
              <Textarea
                id="instructions"
                name="instructions"
                value={editForm.instructions || ""}
                onChange={handleInputChange}
                placeholder="Detailed instructions for contest participants"
                rows={3}
                className="border-brand-purple/30 focus-visible:ring-brand-purple"
              />
            </div>
            
            <div className="grid grid-cols-1 gap-2">
              <Label htmlFor="requirements">Requirements (Optional)</Label>
              <Textarea
                id="requirements"
                name="requirements"
                value={editForm.requirements || ""}
                onChange={handleInputChange}
                placeholder="Any specific requirements for participation"
                rows={3}
                className="border-brand-purple/30 focus-visible:ring-brand-purple"
              />
            </div>
            
            {/* Judges Section */}
            <div className="border-t border-gray-700 pt-4 mt-2">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h3 className="font-semibold">Contest Judges</h3>
                  <p className="text-sm text-gray-400">Add up to 3 judges for your contest</p>
                </div>
                <Button 
                  type="button" 
                  onClick={addJudge}
                  variant="outline"
                  className="text-brand-purple hover:text-brand-purple/80 border-brand-purple/30"
                  disabled={judges.length >= 3}
                  size="sm"
                >
                  Add Judge
                </Button>
              </div>
              
              <div className="space-y-4">
                {judges.map((judge, index) => (
                  <JudgeInput
                    key={index}
                    index={index}
                    judge={judge}
                    onRemove={removeJudge}
                    onChange={(idx, field, value) => handleJudgeChange(idx, field as keyof Judge, value)}
                    canRemove={judges.length > 1}
                  />
                ))}
              </div>
            </div>
          </div>
        </ScrollArea>
        
        <DialogFooter>
          <Button 
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            <X className="h-4 w-4 mr-2" />
            Cancel
          </Button>
          
          <Button 
            onClick={handleSubmit} 
            className="purple-gradient"
            disabled={updating || !editForm.title || !editForm.description}
          >
            {updating ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EditContestDialog; 