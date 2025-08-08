import { useState, useEffect } from "react";
import { useWeb3 } from "@/contexts/PrivyWeb3Context";
import MainLayout from "@/components/layout/MainLayout";
import { getAllAgents } from "@/services/agentService";
import { Agent } from "@/types";
import AgentCard from "@/components/marketplace/AgentCard";
import CreateAgentDialog from "@/components/marketplace/CreateAgentDialog";
import AgentProposalDialog from "@/components/marketplace/AgentProposalDialog";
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
import { Loader2, Plus, Search } from "lucide-react";

// Define the categories for each agent type
const AI_CATEGORIES = ["All", "Data Analysis", "Code Assistant", "Chatbot", "Image Generation", "Text Processing", "Finance", "Education", "Productivity", "Health & Fitness"];
const RENT_CATEGORIES = ["All", "Healthcare", "Finance", "Legal Services", "Software Development", "Marketing", "Human Resources", "Product Management", "Design", "Business Strategy", "Sales", "Customer Support", "Education", "Consulting"];

export default function Marketplace() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [filteredAgents, setFilteredAgents] = useState<Agent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [proposalDialogOpen, setProposalDialogOpen] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  // Only show AI agents
  const activeTab = "ai";
  const [proposalData, setProposalData] = useState<any>(null);
  const { user } = useWeb3();

  // Fetch agents on component mount
  useEffect(() => {
    fetchAgents();
  }, []);

  // Fetch agents from the service
  const fetchAgents = async () => {
    setIsLoading(true);
    try {
      const fetchedAgents = await getAllAgents(activeTab);
      setAgents(fetchedAgents);
      setFilteredAgents(fetchedAgents);
    } catch (error) {
      console.error("Error fetching agents:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Filter agents based on search query and category
  useEffect(() => {
    let result = agents;

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (agent) =>
          agent.name.toLowerCase().includes(query) ||
          agent.description.toLowerCase().includes(query) ||
          agent.category.toLowerCase().includes(query)
      );
    }

    // Filter by category
    if (selectedCategory && selectedCategory !== "All") {
      result = result.filter((agent) => agent.category === selectedCategory);
    }

    setFilteredAgents(result);
  }, [searchQuery, selectedCategory, agents]);

  // Handle agent creation
  const handleAgentCreated = (newAgent: Agent) => {
    setAgents((prev) => [newAgent, ...prev]);
    fetchAgents(); // Refresh the list
  };

  // Handle agent deletion
  const handleAgentDeleted = (agentId: string) => {
    setAgents((prev) => prev.filter((agent) => agent.id !== agentId));
    setFilteredAgents((prev) => prev.filter((agent) => agent.id !== agentId));
  };
  
  // Handle proposal acceptance
  const handleProposalAccepted = (agentType: "ai" | "rent", data: any) => {
    // Store the proposal data for use in the CreateAgentDialog
    setProposalData(data);
    
    // Set the active tab to match the proposal type
    setActiveTab(agentType);
    
    // Close the proposal dialog and open the create dialog
    setProposalDialogOpen(false);
    setCreateDialogOpen(true);
  };

  return (
    <MainLayout>
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold">Agent Marketplace</h1>
          <p className="text-gray-500 mt-1">
            Use AI agents for free or rent professional services
          </p>
        </div>
        <Button
          onClick={() => setProposalDialogOpen(true)}
          className="purple-gradient"
        >
          <Plus className="mr-2 h-4 w-4" />
          List Your Agent
        </Button>
      </div>

      <Tabs 
        defaultValue="ai" 
        value="ai"
        className="mb-8"
      >
        <TabsList className="grid w-full grid-cols-1 max-w-md mx-auto">
          <TabsTrigger value="ai">AI Agents</TabsTrigger>
        </TabsList>

        <TabsContent value="ai">
          <div className="flex flex-col md:flex-row gap-4 mb-8">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search AI agents..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="w-full md:w-64">
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {AI_CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="rent">
          <div className="flex flex-col md:flex-row gap-4 mb-8">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search rent agents..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="w-full md:w-64">
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {RENT_CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {isLoading ? (
        <div className="flex justify-center items-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-brand-purple" />
        </div>
      ) : filteredAgents.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredAgents.map((agent) => (
            <AgentCard
              key={agent.id}
              agent={agent}
              onDelete={handleAgentDeleted}
              agentType={activeTab}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-20">
          <h3 className="text-xl font-semibold mb-2">No agents found</h3>
          <p className="text-gray-500 mb-6">
            {searchQuery || selectedCategory !== "All"
              ? "Try adjusting your search or filters"
              : `No ${activeTab} agents are currently available.`}
          </p>
          <Button
            onClick={() => setProposalDialogOpen(true)}
            className="purple-gradient"
          >
            <Plus className="mr-2 h-4 w-4" />
            Be the first to list a{activeTab === "ai" ? "n AI" : " rent"} agent
          </Button>
        </div>
      )}

      {/* Agent Proposal Dialog */}
      <AgentProposalDialog
        open={proposalDialogOpen}
        onOpenChange={setProposalDialogOpen}
        onProposalAccepted={handleProposalAccepted}
      />

      {/* Agent Creation Dialog */}
      <CreateAgentDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onAgentCreated={handleAgentCreated}
        proposalData={proposalData}
      />
    </div>
    </MainLayout>
  );
}