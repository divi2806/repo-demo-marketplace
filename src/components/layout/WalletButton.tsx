import { FC } from 'react';
import { Wallet, Loader2 } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useWeb3 } from "@/contexts/PrivyWeb3Context";
import { usePrivy } from "@privy-io/react-auth";
import { shortenAddress } from '@/lib/web3Utils';
import LoginButton from './LoginButton';

interface WalletButtonProps {
  className?: string;
  size?: 'default' | 'sm' | 'lg' | 'icon';
  variant?: 'default' | 'gradient';
}

const WalletButton: FC<WalletButtonProps> = ({ 
  className = "", 
  size = "sm",
  variant = "gradient" 
}) => {
  const { isConnected, address, disconnectWallet } = useWeb3();
  const { ready, authenticated, user, login, logout } = usePrivy();
  const connecting = !ready;
  
  // Determine button styling based on variant prop
  const buttonStyle = variant === 'gradient' 
    ? 'purple-gradient'
    : 'bg-brand-dark-lighter hover:bg-brand-dark border border-brand-purple/30';
  
  // Combined className
  const combinedClassName = `${buttonStyle} ${className}`;

  if (connecting) {
    return (
      <Button className={`gap-2 ${combinedClassName}`} size={size} disabled>
        <Loader2 className="h-4 w-4 animate-spin" />
        <span className="hidden md:inline">Connecting...</span>
      </Button>
    );
  }

  // If connected, show the wallet address with option to disconnect
  if (isConnected && address) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button 
              className={`gap-1 ${combinedClassName}`} 
              size={size}
              onClick={() => disconnectWallet()}
            >
              <Wallet className="h-4 w-4" />
              <span className="hidden md:inline">
                {shortenAddress(address)}
              </span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            Click to disconnect wallet
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  // If not connected, show the custom login button
  return <LoginButton size={size} className={combinedClassName} />;
};

export default WalletButton;