import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { UserIcon, Trophy, Check, Building, Coins, Award, Star, Sparkles, Users, Loader2 } from "lucide-react";
import { motion } from "framer-motion";

interface RoleSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRoleSelect: (role: "member" | "sponsor") => void;
  isRequired?: boolean;
}

const FeatureItem = ({ icon: Icon, text, color }: { icon: any; text: string; color: string }) => (
  <motion.div 
    className="flex items-center gap-2 text-sm mb-1.5"
    initial={{ opacity: 0, x: -20 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ duration: 0.3 }}
  >
    <Icon className={`h-4 w-4 text-${color}`} />
    <span className="text-gray-300 text-xs sm:text-sm">{text}</span>
  </motion.div>
);

const RoleSelectionModal = ({ isOpen, onClose, onRoleSelect, isRequired = false }: RoleSelectionModalProps) => {
  const [selectedRole, setSelectedRole] = useState<"member" | "sponsor" | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleContinue = () => {
    if (selectedRole && !isProcessing) {
      console.log(`Role selected: ${selectedRole}`);
      setIsProcessing(true);
      // Call the onRoleSelect function first to ensure role is saved
      onRoleSelect(selectedRole);
      // Don't close the modal - let the context handle it after processing
    }
  };

  const handleOpenChange = (open: boolean) => {
    if (!open && !isRequired && !isProcessing) {
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[650px] p-0 overflow-hidden border border-brand-purple/20 bg-background max-h-[90vh] overflow-y-auto glass-card">
        <motion.div 
          className="bg-gradient-to-r from-brand-purple to-brand-purple-dark p-4 sm:p-6 text-white"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <DialogHeader className="space-y-1 text-left">
            <DialogTitle className="text-xl sm:text-2xl font-bold">Welcome to LokaChaKra</DialogTitle>
            <DialogDescription className="text-brand-purple-50 opacity-90">
              Choose how you want to participate in our community
            </DialogDescription>
          </DialogHeader>
          
          {isRequired && (
            <div className="mt-2 p-2 bg-white/10 rounded-md text-xs sm:text-sm">
              <p className="font-medium text-white">Please select a role to continue using the application</p>
            </div>
          )}
        </motion.div>
        
        <div className="p-4 sm:p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <motion.div 
              className={`relative overflow-hidden rounded-xl border cursor-pointer transition-all ${
                selectedRole === "member" 
                  ? "border-brand-purple ring-2 ring-brand-purple ring-opacity-50" 
                  : "border-border hover:border-brand-purple/30"
              } ${isProcessing ? "pointer-events-none opacity-70" : ""}`}
              onClick={() => !isProcessing && setSelectedRole("member")}
              whileHover={{ scale: isProcessing ? 1 : 1.01 }}
              whileTap={{ scale: isProcessing ? 1 : 0.99 }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              {selectedRole === "member" && (
                <motion.div 
                  className="absolute top-2 right-2 bg-brand-purple rounded-full p-1"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                >
                  <Check className="h-3 w-3 text-white" />
                </motion.div>
              )}
              
              <div className="p-4">
                <div className="flex items-center mb-3">
                  <div className="bg-gradient-to-br from-brand-purple to-brand-purple-dark p-2 rounded-lg mr-3">
                    <UserIcon className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base sm:text-lg">Member</h3>
                    <p className="text-xs text-gray-400">Participate & earn rewards</p>
                  </div>
                </div>
                
                <div className="space-y-3">
                  <div className="border-t border-border pt-3">
                    <h4 className="text-xs font-medium mb-2 text-brand-purple">Features</h4>
                    {selectedRole === "member" ? (
                      <motion.div
                        initial="hidden"
                        animate="visible"
                        variants={{
                          hidden: { opacity: 0 },
                          visible: {
                            opacity: 1,
                            transition: {
                              staggerChildren: 0.1
                            }
                          }
                        }}
                      >
                        <FeatureItem icon={Trophy} text="Enter contests and win prizes" color="brand-purple" />
                        <FeatureItem icon={Coins} text="Earn TASK tokens for completed challenges" color="brand-purple" />
                        <FeatureItem icon={Star} text="Build your profile and reputation" color="brand-purple" />
                        <FeatureItem icon={Users} text="Connect with other community members" color="brand-purple" />
                      </motion.div>
                    ) : (
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs sm:text-sm mb-1">
                          <Trophy className="h-4 w-4 text-brand-purple" />
                          <span className="text-gray-300">Enter contests and win prizes</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs sm:text-sm mb-1">
                          <Coins className="h-4 w-4 text-brand-purple" />
                          <span className="text-gray-300">Earn TASK tokens for challenges</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs sm:text-sm mb-1">
                          <Star className="h-4 w-4 text-brand-purple" />
                          <span className="text-gray-300">Build your profile and reputation</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs sm:text-sm mb-1">
                          <Users className="h-4 w-4 text-brand-purple" />
                          <span className="text-gray-300">Connect with community members</span>
                        </div>
                      </div>
                    )}
                  </div>
                  
                  <div className="bg-brand-purple/5 rounded-lg p-2 text-center">
                    <Badge variant="default" className="bg-brand-purple text-xs mb-1">Recommended</Badge>
                    <p className="text-xs text-gray-400">Perfect for individuals looking to learn and earn rewards</p>
                  </div>
                </div>
              </div>
            </motion.div>
            
            <motion.div 
              className={`relative overflow-hidden rounded-xl border cursor-pointer transition-all ${
                selectedRole === "sponsor" 
                  ? "border-amber-500 ring-2 ring-amber-500 ring-opacity-50" 
                  : "border-border hover:border-amber-500/30"
              } ${isProcessing ? "pointer-events-none opacity-70" : ""}`}
              onClick={() => !isProcessing && setSelectedRole("sponsor")}
              whileHover={{ scale: isProcessing ? 1 : 1.01 }}
              whileTap={{ scale: isProcessing ? 1 : 0.99 }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.1 }}
            >
              {selectedRole === "sponsor" && (
                <motion.div 
                  className="absolute top-2 right-2 bg-amber-500 rounded-full p-1"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                >
                  <Check className="h-3 w-3 text-white" />
                </motion.div>
              )}
              
              <div className="p-4">
                <div className="flex items-center mb-3">
                  <div className="bg-gradient-to-br from-amber-500 to-amber-600 p-2 rounded-lg mr-3">
                    <Building className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base sm:text-lg">Sponsor</h3>
                    <p className="text-xs text-gray-400">Create contests & offer prizes</p>
                  </div>
                </div>
                
                <div className="space-y-3">
                  <div className="border-t border-border pt-3">
                    <h4 className="text-xs font-medium mb-2 text-amber-500">Benefits</h4>
                    {selectedRole === "sponsor" ? (
                      <motion.div
                        initial="hidden"
                        animate="visible"
                        variants={{
                          hidden: { opacity: 0 },
                          visible: {
                            opacity: 1,
                            transition: {
                              staggerChildren: 0.1
                            }
                          }
                        }}
                      >
                        <FeatureItem icon={Sparkles} text="Launch custom challenges for the community" color="amber-500" />
                        <FeatureItem icon={Award} text="Showcase your brand to talented members" color="amber-500" />
                        <FeatureItem icon={Users} text="Connect with skilled participants" color="amber-500" />
                        <FeatureItem icon={Coins} text="Distribute prizes through TASK tokens" color="amber-500" />
                      </motion.div>
                    ) : (
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs sm:text-sm mb-1">
                          <Sparkles className="h-4 w-4 text-amber-500" />
                          <span className="text-gray-300">Launch custom challenges</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs sm:text-sm mb-1">
                          <Award className="h-4 w-4 text-amber-500" />
                          <span className="text-gray-300">Showcase your brand</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs sm:text-sm mb-1">
                          <Users className="h-4 w-4 text-amber-500" />
                          <span className="text-gray-300">Connect with skilled participants</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs sm:text-sm mb-1">
                          <Coins className="h-4 w-4 text-amber-500" />
                          <span className="text-gray-300">Distribute prizes with TASK tokens</span>
                        </div>
                      </div>
                    )}
                  </div>
                  
                  <div className="bg-amber-500/5 rounded-lg p-2 text-center">
                    <Badge variant="default" className="bg-amber-500 text-xs mb-1">Business</Badge>
                    <p className="text-xs text-gray-400">Ideal for organizations looking to engage with our community</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        <motion.div 
          className="bg-brand-dark-lighter p-4 flex flex-row justify-end gap-3 border-t border-brand-purple/10"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.2 }}
        >
          {!isRequired && !isProcessing && (
            <Button 
              variant="outline"
              onClick={onClose} 
              className="text-sm h-9"
              disabled={isProcessing}
            >
              Cancel
            </Button>
          )}
          <Button 
            onClick={handleContinue} 
            disabled={!selectedRole || isProcessing}
            className={`text-sm h-9 ${
              selectedRole === "member" 
                ? "purple-gradient" 
                : selectedRole === "sponsor" 
                ? "bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700" 
                : "purple-gradient opacity-70"
            }`}
          >
            {isProcessing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Setting up your account...
              </>
            ) : (
              `Continue as ${selectedRole || "Member/Sponsor"}`
            )}
          </Button>
        </motion.div>
      </DialogContent>
    </Dialog>
  );
};

export default RoleSelectionModal; 