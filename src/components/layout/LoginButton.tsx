import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Mail, Github, Wallet } from "lucide-react";
import { usePrivy } from "@privy-io/react-auth";
import { useWeb3 } from "@/contexts/PrivyWeb3Context";

interface LoginButtonProps {
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
}

const LoginButton = ({ size = "default", className = "" }: LoginButtonProps) => {
  const { login } = usePrivy();
  const { isConnected, connectWallet } = useWeb3();
  const [showLoginOptions, setShowLoginOptions] = useState(false);

  const handleConnect = async () => {
    if (isConnected) return;
    
    // Show login options dialog
    setShowLoginOptions(true);
  };

  const handleLoginMethod = async (method: 'email' | 'google' | 'github' | 'wallet') => {
    try {
      await login();
      setShowLoginOptions(false);
    } catch (error) {
      console.error("Login error:", error);
    }
  };

  return (
    <>
      <Button
        onClick={handleConnect}
        size={size}
        className={`purple-gradient relative overflow-hidden group ${className}`}
      >
        <span className="relative z-10">Join Now</span>
        <span className="absolute inset-0 bg-white/20 transform translate-y-full group-hover:translate-y-0 transition-transform duration-300"></span>
      </Button>

      <Dialog open={showLoginOptions} onOpenChange={setShowLoginOptions}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Sign In to LokaChaKra</DialogTitle>
          </DialogHeader>
          
          <div className="py-6 flex flex-col gap-3">
            <Button 
              variant="outline" 
              className="w-full justify-start gap-2 text-base font-normal"
              onClick={() => handleLoginMethod('email')}
            >
              <Mail className="h-5 w-5" />
              Continue with Email
            </Button>
            
            <Button 
              variant="outline" 
              className="w-full justify-start gap-2 text-base font-normal"
              onClick={() => handleLoginMethod('google')}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" className="mr-2">
                <path
                  fill="currentColor"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="currentColor"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="currentColor"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="currentColor"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Continue with Google
            </Button>
            
            <Button 
              variant="outline" 
              className="w-full justify-start gap-2 text-base font-normal"
              onClick={() => handleLoginMethod('github')}
            >
              <Github className="h-5 w-5" />
              Continue with GitHub
            </Button>
            
            <Button 
              variant="outline" 
              className="w-full justify-start gap-2 text-base font-normal"
              onClick={() => handleLoginMethod('wallet')}
            >
              <Wallet className="h-5 w-5" />
              Continue with Wallet
            </Button>
            
            <div className="text-center text-sm text-muted-foreground mt-4">
              By continuing, you agree to our Terms of Service and Privacy Policy.
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default LoginButton; 