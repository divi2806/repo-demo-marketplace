import { Link } from "react-router-dom";
import { 
  Home,
  Trophy,
  Info,
  BarChart,
  User,
  MessageSquare,
  Building,
  ShoppingBag,
  Shield,
  LogOut,
  Wallet,
  Store,
  Gamepad,
  Tag
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWeb3 } from "@/contexts/PrivyWeb3Context";
import LoginButton from "./LoginButton";

interface MobileMenuProps {
  isOpen: boolean;
}

const MobileMenu = ({ isOpen }: MobileMenuProps) => {
  const { isConnected, user, disconnectWallet } = useWeb3();
  const isSponsor = user?.role === "sponsor";
  
  if (!isOpen) return null;
  
  return (
    <div className="fixed inset-x-0 top-14 z-50 lg:hidden">
      <div className="bg-brand-dark border-b border-brand-purple/20 p-4 shadow-lg">
        <div className="flex flex-col gap-3">
          {!isConnected ? (
            <div className="flex justify-center my-4">
              <LoginButton size="lg" />
            </div>
          ) : null}
          
          <MobileMenuItem href="/" icon={<Home />} text="Home" />
          <MobileMenuItem href="/dashboard" icon={<BarChart />} text="Dashboard" />
          <MobileMenuItem href="/leaderboard" icon={<Trophy />} text="Leaderboard" />
          <MobileMenuItem href="/contests" icon={<Trophy />} text="Contests" />
          <MobileMenuItem href="/marketplace" icon={<ShoppingBag />} text="Marketplace" />
          {!isSponsor && <MobileMenuItem href="/store" icon={<Tag />} text="Store" />}
          {!isSponsor && <MobileMenuItem href="/games" icon={<Gamepad />} text="Games" />}
          <MobileMenuItem href="/chat" icon={<MessageSquare />} text="Chat with Zappy" />
          <MobileMenuItem href="/about" icon={<Info />} text="About" />
          
          {isConnected && (
            <>
              <MobileMenuItem href="/profile" icon={<User />} text="Profile" />
              
              {user?.role === 'sponsor' && (
                <MobileMenuItem href="/sponsor" icon={<Shield />} text="Sponsor Dashboard" />
              )}
              
              <button 
                className="flex items-center gap-3 px-4 py-2 text-red-400 hover:bg-brand-dark-lighter rounded-md"
                onClick={() => disconnectWallet()}
              >
                <LogOut className="h-5 w-5" />
                <span>Disconnect</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

interface MobileMenuItemProps {
  href: string;
  icon: React.ReactNode;
  text: string;
}

const MobileMenuItem = ({ href, icon, text }: MobileMenuItemProps) => {
  return (
    <Link 
      to={href} 
      className="flex items-center gap-3 px-4 py-2 text-gray-300 hover:text-white hover:bg-brand-dark-lighter rounded-md"
    >
      <span className="text-gray-400">{icon}</span>
      <span>{text}</span>
    </Link>
  );
};

export default MobileMenu;
