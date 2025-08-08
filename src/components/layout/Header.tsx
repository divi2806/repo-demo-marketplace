import { Link, useLocation } from "react-router-dom";
import { 
  Wallet, 
  Trophy, 
  Home, 
  Info,
  Menu, 
  X, 
  User, 
  BarChart,
  MessageSquare,
  ChevronDown,
  Building,
  Medal,
  Coins,
  RefreshCw,
  Check,
  Loader2,
  Crown,
  Zap,
  Award,
  Plus
} from "lucide-react";
import { useState, useEffect } from 'react';

import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useWeb3 } from "@/contexts/PrivyWeb3Context";
import { shortenAddress } from "@/lib/web3Utils";
import NavLinks from "./NavLinks";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import WalletButton from "./WalletButton";
import LoginButton from "./LoginButton";
import { getUserActiveXpBoosts } from "@/services/storeService";
import BuyTokensDialog from "../tokens/BuyTokensDialog";

interface HeaderProps {
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
}

const Header = ({ mobileMenuOpen, setMobileMenuOpen }: HeaderProps) => {
  const location = useLocation();
  const { 
    isConnected, 
    address, 
    user, 
    disconnectWallet, 
    tokenBalance, 
    fetchTokenBalance,
    airdropInProgress
  } = useWeb3();
  
  const [activeXpBoosts, setActiveXpBoosts] = useState<any[]>([]);
  const [xpBoostTimeLeft, setXpBoostTimeLeft] = useState<string>('');
  const [highestMultiplier, setHighestMultiplier] = useState<number>(0);
  const [buyTokensDialogOpen, setBuyTokensDialogOpen] = useState(false);
  
  // Fetch active XP boosts
  useEffect(() => {
    const fetchActiveXpBoosts = async () => {
      if (isConnected && user?.id) {
        try {
          const boosts = await getUserActiveXpBoosts(user.id);
          setActiveXpBoosts(boosts);
          
          if (boosts.length > 0) {
            // Find the highest multiplier
            const highest = Math.max(...boosts.map((boost: any) => boost.multiplier));
            setHighestMultiplier(highest);
            
            // Find the boost with the longest time left
            const now = new Date();
            const latestExpiry = new Date(Math.max(
              ...boosts.map((boost: any) => new Date(boost.expiresAt).getTime())
            ));
            
            // Start the timer
            updateTimeLeft(latestExpiry);
            
            // Set up interval to update time left
            const interval = setInterval(() => {
              updateTimeLeft(latestExpiry);
            }, 1000);
            
            return () => clearInterval(interval);
          }
        } catch (error) {
          console.error("Error fetching active XP boosts:", error);
        }
      }
    };
    
    fetchActiveXpBoosts();
  }, [isConnected, user?.id]);
  
  // Update time left for XP boost
  const updateTimeLeft = (expiryDate: Date) => {
    const now = new Date();
    const diff = expiryDate.getTime() - now.getTime();
    
    if (diff <= 0) {
      setXpBoostTimeLeft('Expired');
      setActiveXpBoosts([]);
      setHighestMultiplier(0);
      return;
    }
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    
    setXpBoostTimeLeft(`${hours}h ${minutes}m ${seconds}s`);
  };

  // Render different views based on connection status
  const renderUserSection = () => {
    // Not connected
    if (!isConnected) {
      return <LoginButton size="default" className="gap-1 purple-gradient" />;
    }
    
    // Airdrop in progress
    if (isConnected && airdropInProgress) {
      return (
        <Button 
          variant="outline" 
          className="purple-glow-hover border-brand-purple/50 flex items-center gap-1"
          disabled={true}
        >
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Airdropping Tokens...</span>
        </Button>
      );
    }
    
    // Connected - show full user profile section
    return (
      <div className="hidden md:flex items-center gap-2">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="px-3 py-1.5 rounded-full bg-brand-dark-lighter text-xs font-medium border border-yellow-500/20 flex items-center gap-1 group">
                <Coins className="h-3 w-3 text-yellow-400" />
                <span className="text-yellow-400 font-semibold">
                  {tokenBalance}
                </span>
                <span className="text-gray-400">$LOKA</span>
                <button 
                  onClick={(e) => {
                    e.preventDefault();
                    fetchTokenBalance();
                  }}
                  className="ml-1 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <RefreshCw className="h-3 w-3" />
                </button>
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    setBuyTokensDialogOpen(true);
                  }}
                  className="ml-1 text-yellow-400 hover:text-yellow-300 transition-colors"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p>Your current TASK token balance</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        
        {/* XP Boost Indicator */}
        {activeXpBoosts.length > 0 && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="px-3 py-1.5 rounded-full bg-brand-dark-lighter text-xs font-medium border border-yellow-500/20 flex items-center gap-1 animate-pulse">
                  <Zap className="h-3 w-3 text-yellow-400" />
                  <span className="text-yellow-400 font-semibold">
                    {highestMultiplier}x XP
                  </span>
                  <span className="text-gray-400">{xpBoostTimeLeft}</span>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p>Active XP Booster: {highestMultiplier}x multiplier for all XP earned</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
        
        {/* User Badge (if any) */}
        {user?.activeBadge && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="h-8 w-8 rounded-full overflow-hidden border border-brand-purple/30 ring-2 ring-brand-purple/10">
                  <img 
                    src={user.activeBadge.imageUrl} 
                    alt={user.activeBadge.name}
                    className="h-full w-full object-cover"
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <div className="flex flex-col items-center gap-1">
                  <p className="font-medium">{user.activeBadge.name}</p>
                  <span className={`text-xs ${
                    user.activeBadge.rarity === 'legendary' ? 'text-orange-400' :
                    user.activeBadge.rarity === 'epic' ? 'text-purple-400' :
                    user.activeBadge.rarity === 'rare' ? 'text-blue-400' :
                    'text-gray-400'
                  }`}>
                    {user.activeBadge.rarity.charAt(0).toUpperCase() + user.activeBadge.rarity.slice(1)} Badge
                  </span>
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
        
        {user?.stage && (
          <div className="px-2 py-1 rounded-full bg-brand-dark-lighter text-xs font-medium border border-brand-purple/20 flex items-center gap-1">
            <Medal className="h-3 w-3 text-brand-purple" />
            <span>{user.stage}</span>
          </div>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 px-2 py-1 rounded-md hover:bg-brand-dark-lighter/50 transition-colors">
              <Avatar className="h-8 w-8 border border-brand-purple/30 ring-2 ring-brand-purple/10">
                <AvatarImage src={user?.avatarUrl} />
                <AvatarFallback className="bg-brand-dark-lighter text-brand-purple">
                  {user?.username?.[0] || user?.address?.[0] || "U"}
                </AvatarFallback>
              </Avatar>
              <div className="flex items-center">
                <span className="text-sm font-medium mr-1">
                  {user?.username || shortenAddress(address || "")}
                </span>
                {user?.role === "sponsor" && (
                  <div className="mr-1 relative">
                    <Crown className="h-3 w-3 text-yellow-400" />
                  </div>
                )}
                {(!user?.role || user?.role === "member") && (
                  <div className="mr-1 relative">
                    <Medal className="h-3 w-3 text-brand-purple" />
                  </div>
                )}
                <ChevronDown className="h-4 w-4 text-gray-400" />
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="glass-card border-brand-purple/20">
            <DropdownMenuLabel>
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span>{user?.username || "User"}</span>
                  {user?.role === "sponsor" && (
                    <div className="bg-gradient-to-r from-yellow-300 to-amber-500 rounded-full px-2 py-0.5 text-xs text-black font-medium flex items-center">
                      <Crown className="h-3 w-3 mr-1" />
                      Sponsor
                    </div>
                  )}
                  {(!user?.role || user?.role === "member") && (
                    <div className="bg-gradient-to-r from-brand-purple to-brand-purple-dark rounded-full px-2 py-0.5 text-xs text-white font-medium flex items-center">
                      <Medal className="h-3 w-3 mr-1" />
                      Member
                    </div>
                  )}
                </div>
                <span className="text-xs text-gray-400">{shortenAddress(address || "")}</span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-brand-purple/10" />
            <DropdownMenuItem className="cursor-pointer" asChild>
              <Link to="/profile" className="flex items-center gap-2">
                <User className="h-4 w-4" />
                <span>Profile</span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem className="cursor-pointer" asChild>
              <Link to="/dashboard" className="flex items-center gap-2">
                <BarChart className="h-4 w-4" />
                <span>Dashboard</span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem className="cursor-pointer" asChild>
              <Link to="/chat" className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                <span>Chat with Zappy</span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-brand-purple/10" />
            <DropdownMenuItem className="cursor-pointer text-red-500" onClick={disconnectWallet}>
              <Wallet className="h-4 w-4 mr-2" />
              <span>Disconnect</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  };

  return (
    <header className="sticky top-0 z-40 border-b border-brand-purple/20 bg-brand-dark-darker/80 backdrop-blur-sm">
      <nav className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          {/* Left: Logo */}
          <div className="flex-shrink-0">
            <Link to="/" className="flex items-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-brand-purple text-white font-bold text-lg">
                $
              </div>
              <span className="ml-2 font-bold text-lg">LokaChaKra</span>
            </Link>
          </div>
  
          {/* Middle: Nav Links (desktop) */}
          <div className="hidden md:block">
            <div className="flex items-center space-x-4">
              <NavLinks />
            </div>
          </div>
  
          {/* Right: Button and Mobile Menu */}
          <div className="flex items-center gap-2">
            {/* User wallet/login section */}
            {renderUserSection()}
            
            {/* Mobile menu button */}
            <div className="flex md:hidden">
              <button
                type="button"
                className="ml-2 inline-flex items-center justify-center rounded-md p-2 text-gray-300 hover:bg-brand-dark-lighter/50 hover:text-white"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                <span className="sr-only">Open main menu</span>
                {mobileMenuOpen ? (
                  <X className="block h-6 w-6" aria-hidden="true" />
                ) : (
                  <Menu className="block h-6 w-6" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>
      </nav>
      
      {/* Buy Tokens Dialog */}
      <BuyTokensDialog
        open={buyTokensDialogOpen}
        onOpenChange={setBuyTokensDialogOpen}
      />
    </header>
  );
};

export default Header;
