import { useState, useEffect } from "react";
import { useWeb3 } from "@/contexts/PrivyWeb3Context";
import MainLayout from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Search, Tag, Gift, Zap, Award, Image, Package, RefreshCw } from "lucide-react";
import StoreItemCard from "@/components/store/StoreItemCard";
import RedeemItemCard from "@/components/store/RedeemItemCard";
import { getAllStoreItems, getAllRedeemItems, forceReseedStoreItems } from "@/services/storeService";
import { StoreItem, RedeemItem } from "@/types/store";
import { toast } from "sonner";

const StorePage = () => {
  const { user, isConnected, tokenBalance } = useWeb3();
  const [storeItems, setStoreItems] = useState<StoreItem[]>([]);
  const [redeemItems, setRedeemItems] = useState<RedeemItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [storeCategory, setStoreCategory] = useState("all");
  const [redeemCategory, setRedeemCategory] = useState("all");
  const [activeTab, setActiveTab] = useState("store");

  // Store categories
  const storeCategories = ["all", "XP Boosters", "Badges", "Avatars", "Mystery Boxes"];
  
  // Redeem categories
  const redeemCategories = ["all", "Subscriptions", "Memberships", "Hardware"];

  useEffect(() => {
    const fetchItems = async () => {
      setIsLoading(true);
      try {
        const [storeItemsData, redeemItemsData] = await Promise.all([
          getAllStoreItems(),
          getAllRedeemItems()
        ]);
        setStoreItems(storeItemsData);
        setRedeemItems(redeemItemsData);
      } catch (error) {
        console.error("Error fetching store items:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchItems();
  }, []);

  // Create a separate refresh function that doesn't depend on component mount
  const refreshItems = async () => {
    setIsLoading(true);
    try {
      const [storeItemsData, redeemItemsData] = await Promise.all([
        getAllStoreItems(),
        getAllRedeemItems()
      ]);
      setStoreItems(storeItemsData);
      setRedeemItems(redeemItemsData);
    } catch (error) {
      console.error("Error refreshing items:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle refresh after purchase or redeem
  const handleRefresh = () => {
    refreshItems();
  };

  // Filter store items based on search and category
  const filteredStoreItems = storeItems.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = storeCategory === "all" || item.category === storeCategory;
    return matchesSearch && matchesCategory;
  });

  // Group store items by category
  const categorizedStoreItems = storeCategories.reduce((acc, category) => {
    if (category === "all") return acc;
    
    const items = filteredStoreItems.filter(item => item.category === category);
    if (items.length > 0) {
      acc[category] = items;
    }
    return acc;
  }, {} as Record<string, StoreItem[]>);

  // Filter redeem items based on search and category
  const filteredRedeemItems = redeemItems.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = redeemCategory === "all" || item.category === redeemCategory;
    // Filter out Gift Cards category
    return matchesSearch && matchesCategory && item.category !== "Gift Cards";
  });

  // Group redeem items by category
  const categorizedRedeemItems = redeemCategories.reduce((acc, category) => {
    if (category === "all") return acc;
    
    const items = filteredRedeemItems.filter(item => item.category === category);
    if (items.length > 0) {
      acc[category] = items;
    }
    return acc;
  }, {} as Record<string, RedeemItem[]>);

  // Get category icon
  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "XP Boosters":
        return <Zap className="h-5 w-5 text-yellow-400" />;
      case "Badges":
        return <Award className="h-5 w-5 text-purple-400" />;
      case "Avatars":
        return <Image className="h-5 w-5 text-blue-400" />;
      case "Mystery Boxes":
        return <Package className="h-5 w-5 text-pink-400" />;
      case "Gift Cards":
        return <Gift className="h-5 w-5 text-green-400" />;
      case "Subscriptions":
        return <Zap className="h-5 w-5 text-blue-400" />;
      case "Memberships":
        return <Award className="h-5 w-5 text-purple-400" />;
      case "Hardware":
        return <Package className="h-5 w-5 text-orange-400" />;
      default:
        return <Tag className="h-5 w-5 text-brand-purple" />;
    }
  };

  // Admin function to force reseed store items
  const handleForceReseed = async () => {
    try {
      setIsLoading(true);
      toast.loading("Reseeding store items...");
      
      const result = await forceReseedStoreItems();
      
      if (result) {
        toast.success("Store items reseeded successfully!");
        await refreshItems();
      } else {
        toast.error("Failed to reseed store items");
      }
    } catch (error) {
      console.error("Error reseeding store items:", error);
      toast.error("An error occurred while reseeding store items");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <MainLayout>
      <div className="container max-w-7xl mx-auto py-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Tag className="h-8 w-8 text-brand-purple" />
              Store
            </h1>
            <p className="text-gray-400 mt-1">
              Purchase items with your $LOKA tokens to boost your progress and customize your profile
            </p>
          </div>
          
          {isConnected && (
            <div className="bg-brand-dark-lighter px-4 py-2 rounded-lg flex items-center">
              <span className="text-gray-400 mr-2">Balance:</span>
              <span className="font-bold text-yellow-400">{tokenBalance}</span>
                                <span className="text-yellow-400 ml-1">$LOKA</span>
            </div>
          )}
          
          {/* Admin debug button */}
          {user?.id === "user_J4ckr1am" && (
            <Button
              variant="outline"
              size="sm"
              className="ml-2 flex items-center gap-1"
              onClick={handleForceReseed}
              disabled={isLoading}
            >
              <RefreshCw className="h-3 w-3" />
              Reseed Store
            </Button>
          )}
        </div>

        <Tabs defaultValue="store" className="w-full" onValueChange={setActiveTab}>
          <TabsList className="grid grid-cols-2 w-full max-w-md mx-auto mb-6">
            <TabsTrigger value="store" className="flex items-center gap-2">
              <Tag className="h-4 w-4" />
              Store Items
            </TabsTrigger>
            <TabsTrigger value="redeem" className="flex items-center gap-2">
              <Gift className="h-4 w-4" />
                              Redeem $LOKA
            </TabsTrigger>
          </TabsList>

          {/* Search and Filter Controls */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="relative flex-grow">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search items..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            
            {activeTab === "store" ? (
              <Select value={storeCategory} onValueChange={setStoreCategory}>
                <SelectTrigger className="w-full md:w-[180px]">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  {storeCategories.map((category) => (
                    <SelectItem key={category} value={category} className="flex items-center gap-2">
                      <div className="flex items-center gap-2">
                        {getCategoryIcon(category)}
                        <span>{category === "all" ? "All Categories" : category}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Select value={redeemCategory} onValueChange={setRedeemCategory}>
                <SelectTrigger className="w-full md:w-[180px]">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  {redeemCategories.map((category) => (
                    <SelectItem key={category} value={category}>
                      <div className="flex items-center gap-2">
                        {getCategoryIcon(category)}
                        <span>{category === "all" ? "All Categories" : category}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <TabsContent value="store" className="mt-0">
            {isLoading ? (
              <div className="flex justify-center items-center py-20">
                <Loader2 className="h-8 w-8 animate-spin text-brand-purple" />
              </div>
            ) : filteredStoreItems.length > 0 ? (
              <div className="space-y-12">
                {storeCategory === "all" ? (
                  // Show items categorized
                  Object.entries(categorizedStoreItems).map(([category, items]) => (
                    <div key={category} className="space-y-4">
                      <div className="flex items-center gap-2 border-b border-gray-800 pb-2">
                        {getCategoryIcon(category)}
                        <h2 className="text-xl font-semibold">{category}</h2>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {items.map((item) => (
                          <StoreItemCard key={item.id} item={item} onPurchase={handleRefresh} />
                        ))}
                      </div>
                    </div>
                  ))
                ) : (
                  // Show only filtered category
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredStoreItems.map((item) => (
                      <StoreItemCard key={item.id} item={item} onPurchase={handleRefresh} />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-20">
                <p className="text-gray-400">No store items found matching your search criteria.</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="redeem" className="mt-0">
            {isLoading ? (
              <div className="flex justify-center items-center py-20">
                <Loader2 className="h-8 w-8 animate-spin text-brand-purple" />
              </div>
            ) : filteredRedeemItems.length > 0 ? (
              <div className="space-y-12">
                {redeemCategory === "all" ? (
                  // Show items categorized
                  Object.entries(categorizedRedeemItems).map(([category, items]) => (
                    <div key={category} className="space-y-4">
                      <div className="flex items-center gap-2 border-b border-gray-800 pb-2">
                        {getCategoryIcon(category)}
                        <h2 className="text-xl font-semibold">{category}</h2>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {items.map((item) => (
                          <RedeemItemCard key={item.id} item={item} onRedeem={handleRefresh} />
                        ))}
                      </div>
                    </div>
                  ))
                ) : (
                  // Show only filtered category
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredRedeemItems.map((item) => (
                      <RedeemItemCard key={item.id} item={item} onRedeem={handleRefresh} />
                    ))}
                  </div>
                )}
                
                {/* Company specific rewards coming soon section */}
                <div className="mt-12 pt-8 border-t border-gray-800">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="p-2 rounded-md bg-gray-800">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
                    </div>
                    <h2 className="text-xl font-semibold text-gray-400">Company Specific Rewards</h2>
                  </div>
                  
                  <div className="bg-gray-900/50 border border-gray-800 rounded-lg p-8 text-center">
                    <div className="mx-auto w-16 h-16 rounded-full bg-gray-800 flex items-center justify-center mb-4">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
                    </div>
                    <h3 className="text-xl font-medium text-gray-300 mb-2">Coming Soon</h3>
                    <p className="text-gray-400 max-w-lg mx-auto">
                      Company specific rewards will be available soon. Stay tuned for exclusive rewards from our partner companies.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-20">
                <p className="text-gray-400">No redeem items found matching your search criteria.</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default StorePage; 
