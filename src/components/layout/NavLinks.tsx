import { Link, useLocation } from "react-router-dom";
import { Building } from "lucide-react";

interface NavLinksProps {
  className?: string;
  vertical?: boolean;
}

const NavLinks = ({ className = "", vertical = false }: NavLinksProps) => {
  const location = useLocation();
  
  const getNavigation = () => {
    // Only show marketplace for everyone
    return [
      { name: "Marketplace", to: "/marketplace", icon: Building }
    ];
  };

  const navigation = getNavigation();

  return (
    <nav className={`${className} flex ${vertical ? 'flex-col gap-1' : 'items-center gap-1'}`}>
      {navigation.map((item) => {
        const isActive = location.pathname === item.to;
        return (
          <Link
            key={item.name}
            to={item.to}
            className={`flex items-center ${vertical ? 'gap-2' : 'gap-1'} ${vertical ? 'px-2 py-1.5' : 'px-2 py-1.5'} ${vertical ? 'text-sm' : 'text-sm'} font-medium rounded-md transition-colors
              ${isActive 
                ? "bg-brand-purple/20 text-brand-purple" 
                : "text-gray-400 hover:text-brand-purple hover:bg-brand-dark-lighter/30"
              }`}
          >
            <item.icon className={`${vertical ? 'h-4 w-4' : 'h-4 w-4'}`} />
            {item.name}
          </Link>
        );
      })}
    </nav>
  );
};

export default NavLinks;
