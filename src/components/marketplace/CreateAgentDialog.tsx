import { useState, useEffect } from "react";
import { Loader2, Rocket, Coins, Users } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useWeb3 } from "@/contexts/PrivyWeb3Context";
import { addAgent } from "@/services/agentService";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import usePrivyTransactions from "@/hooks/usePrivyTransactions";
import { Agent } from "@/types";

// AI Agent form schema
const aiFormSchema = z.object({
  name: z.string().min(3, { message: "Name must be at least 3 characters" }).max(50),
  displayName: z.string().min(2, { message: "Display name must be at least 2 characters" }).max(30),
  description: z.string().min(20, { message: "Description must be at least 20 characters" }).max(300),
  category: z.string().min(1, { message: "Please select a category" }),
  githubUrl: z.string().url({ message: "Please enter a valid URL" }).optional().or(z.literal("")),
  price: z.number().min(10, { message: "Minimum price is 10 $LOKA" }).max(10000, { message: "Maximum price is 10,000 $LOKA" }),
  agentType: z.literal("ai")
});

// Rent Agent form schema (AI Agents from third parties)
const rentFormSchema = z.object({
  name: z.string().min(3, { message: "Name must be at least 3 characters" }).max(50),
  displayName: z.string().min(2, { message: "Company/Provider name must be at least 2 characters" }).max(30),
  description: z.string().min(20, { message: "Description must be at least 20 characters" }).max(300),
  category: z.string().min(1, { message: "Please select a category" }),
  price: z.number().min(10, { message: "Minimum price is 10 $LOKA" }).max(10000, { message: "Maximum price is 10,000 $LOKA" }),
  experience: z.string().min(2, { message: "Model/Technology info is required" }).max(50),
  location: z.string().min(2, { message: "Deployment info is required" }).max(100),
  availability: z.string().min(2, { message: "Availability is required" }).max(100),
  contactMethod: z.string().min(2, { message: "Integration method is required" }).max(100),
  qualifications: z.array(z.string()).optional(),
  agentType: z.literal("rent")
});

type AIFormValues = z.infer<typeof aiFormSchema>;
type RentFormValues = z.infer<typeof rentFormSchema>;

interface CreateAgentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAgentCreated: (agent: Agent) => void;
  proposalData?: any; // Data from the proposal form
}

const AI_CATEGORIES = [
  "Data Analysis", 
  "Code Assistant", 
  "Chatbot", 
  "Image Generation", 
  "Text Processing", 
  "Finance", 
  "Education", 
  "Productivity", 
  "Health & Fitness"
];

const RENT_CATEGORIES = [
  "Healthcare", 
  "Finance", 
  "Legal Services", 
  "Software Development", 
  "Marketing", 
  "Human Resources", 
  "Product Management", 
  "Design", 
  "Business Strategy", 
  "Sales", 
  "Customer Support", 
  "Education", 
  "Consulting"
];

// Receiver address for listing fees
const RECEIVER_ADDRESS = 'EhFTWzaEXM9baSFSMM22cJiG8KjmsMLiFWi27DVc2Zq6';

const CreateAgentDialog: React.FC<CreateAgentDialogProps> = ({
  open,
  onOpenChange,
  onAgentCreated,
  proposalData
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<"ai" | "rent">("ai");
  const { user, address } = useWeb3();
  const { listAiAgent, requestSolAirdrop, isReady } = usePrivyTransactions();
  const [selectedQualifications, setSelectedQualifications] = useState<string[]>([]);
  const [requestingSolAirdrop, setRequestingSolAirdrop] = useState(false);

  // Initialize AI form with default values
  const aiForm = useForm<AIFormValues>({
    resolver: zodResolver(aiFormSchema),
    defaultValues: {
      name: "",
      displayName: user?.username || "",
      description: "",
      category: "",
      githubUrl: "",
      price: 100,
      agentType: "ai"
    },
  });

  // Initialize Rent form with default values
  const rentForm = useForm<RentFormValues>({
    resolver: zodResolver(rentFormSchema),
    defaultValues: {
      name: "",
      displayName: user?.username || "",
      description: "",
      category: "",
      price: 200,
      experience: "",
      location: "",
      availability: "",
      contactMethod: "",
      qualifications: [],
      agentType: "rent"
    },
  });

  // Update form default values when user changes
  useEffect(() => {
    if (user?.username) {
      aiForm.setValue('displayName', user.username);
      rentForm.setValue('displayName', user.username);
    }
  }, [user, aiForm, rentForm]);
  
  // Handle proposal data when it changes
  useEffect(() => {
    if (proposalData) {
      // Set active tab based on proposal type
      if (proposalData.agentPurpose) {
        // This is an AI agent proposal
        setActiveTab("ai");
        
        // Pre-fill AI form with relevant proposal data
        aiForm.setValue("name", proposalData.companyName ? `${proposalData.companyName} AI` : "");
        aiForm.setValue("description", proposalData.agentPurpose || "");
        
        // Set a default category if one is not already set
        if (!aiForm.getValues("category")) {
          aiForm.setValue("category", "Code Assistant");
        }
      } else if (proposalData.serviceDescription) {
        // This is a Rent agent proposal
        setActiveTab("rent");
        
        // Pre-fill Rent form with relevant proposal data
        rentForm.setValue("name", proposalData.companyName ? `${proposalData.companyName} Service` : "");
        rentForm.setValue("description", proposalData.serviceDescription || "");
        
        // Set qualifications if available in the proposal
        if (proposalData.expertiseAreas) {
          const expertise = proposalData.expertiseAreas
            .split(',')
            .map((item: string) => item.trim())
            .filter((item: string) => item.length > 0);
            
          if (expertise.length > 0) {
            setSelectedQualifications(expertise.slice(0, 5)); // Limit to 5 qualifications
          }
        }
        
        // Set location and availability if available
        if (proposalData.location) {
          rentForm.setValue("location", proposalData.location);
        }
        
        if (proposalData.availabilityDetails) {
          rentForm.setValue("availability", proposalData.availabilityDetails);
        }
        
        if (proposalData.contactMethod) {
          rentForm.setValue("contactMethod", proposalData.contactMethod);
        }
        
        // Set a default category if one is not already set
        if (!rentForm.getValues("category")) {
          rentForm.setValue("category", "Software Development");
        }
      }
    }
  }, [proposalData, aiForm, rentForm]);

  const handleQualificationChange = (qualification: string, checked: boolean) => {
    if (checked) {
      setSelectedQualifications([...selectedQualifications, qualification]);
    } else {
      setSelectedQualifications(selectedQualifications.filter(q => q !== qualification));
    }
    
    // Update the form value
    rentForm.setValue('qualifications', 
      checked 
        ? [...selectedQualifications, qualification]
        : selectedQualifications.filter(q => q !== qualification)
    );
  };

  const onSubmitAI = async (data: AIFormValues) => {
    if (!user?.id || !address) {
      toast.error("You need to connect your wallet first");
      return;
    }

    if (!user.signatureVerified) {
      toast.error("Please verify your wallet signature first", {
        description: "Verification is required before listing agents.",
        action: {
          label: "Go to Profile",
          onClick: () => window.location.href = "/profile"
        }
      });
      return;
    }

    setIsSubmitting(true);
    try {
      // Show processing message
      toast.info("Processing listing fee of 20 LOKA tokens...");
      
      // Charge the 20 LOKA tokens fee for listing an AI agent
      try {
        // Send tokens to the receiver address for the listing fee
        const txResult = await listAiAgent(RECEIVER_ADDRESS, 20);
        
        toast.success("Listing fee paid successfully!", {
          description: `Transaction confirmed with signature: ${txResult.signature.slice(0, 10)}...`
        });
      } catch (error: any) {
        console.error("Error charging listing fee:", error);
        
        // Handle SOL gas fee issues specifically
        if (error.message?.includes('SOL balance') || error.message?.includes('transaction fees')) {
          toast.error("Insufficient SOL for gas fees", {
            description: "You need SOL to pay for transaction fees on Solana.",
            action: {
              label: "Get SOL Airdrop",
              onClick: async () => {
                setRequestingSolAirdrop(true);
                try {
                  const success = await requestSolAirdrop();
                  if (success) {
                    toast.success("SOL airdrop successful! You can now try listing your agent again.");
                  } else {
                    toast.error("SOL airdrop failed. Please try again later.");
                  }
                } finally {
                  setRequestingSolAirdrop(false);
                }
              }
            }
          });
          setIsSubmitting(false);
          return;
        }
        
        toast.error("Failed to process listing fee", {
          description: error.message || "Please ensure you have at least 20 LOKA tokens and try again."
        });
        setIsSubmitting(false);
        return;
      }

      // Create a new AI agent
      const newAgent = {
        name: data.name,
        description: data.description,
        category: data.category,
        githubUrl: data.githubUrl,
        price: data.price,
        rating: 0,
        ratingCount: 0,
        creatorId: user.id,
        creatorName: data.displayName || user.username || "Anonymous",
        creatorAvatarUrl: user.avatarUrl || `https://api.dicebear.com/6.x/avataaars/svg?seed=${user.id}`,
        imageUrl: `https://api.dicebear.com/6.x/bottts/svg?seed=${Date.now()}`,
        purchasedBy: [],
        agentType: "ai" as const
      };

      // Add to Firebase
      const createdAgent = await addAgent(newAgent);
      
      toast.success("Agent listed successfully!", {
        description: "Your AI agent is now available on the marketplace.",
      });
      
      onAgentCreated(createdAgent);
      aiForm.reset();
      onOpenChange(false);
    } catch (error) {
      console.error("Error creating agent:", error);
      toast.error("Failed to list agent", {
        description: "There was an error while creating your agent. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const onSubmitRent = async (data: RentFormValues) => {
    if (!user?.id) {
      toast.error("You need to connect your wallet first");
      return;
    }

    setIsSubmitting(true);
    try {
      // Create a new Rent agent
      const newAgent = {
        name: data.name,
        description: data.description,
        category: data.category,
        price: data.price,
        rating: 0,
        ratingCount: 0,
        creatorId: user.id,
        creatorName: data.displayName || user.username || "Anonymous",
        creatorAvatarUrl: user.avatarUrl || `https://api.dicebear.com/6.x/avataaars/svg?seed=${user.id}`,
        imageUrl: `https://api.dicebear.com/6.x/personas/svg?seed=${Date.now()}`,
        purchasedBy: [],
        agentType: "rent" as const,
        experience: data.experience,
        location: data.location,
        availability: data.availability,
        contactMethod: data.contactMethod,
        qualifications: selectedQualifications,
        rentedBy: []
      };

      // Add to Firebase
      const createdAgent = await addAgent(newAgent);
      
      toast.success("Rent agent listed successfully!", {
        description: "Your rent agent is now available on the marketplace.",
      });
      
      onAgentCreated(createdAgent);
      rentForm.reset();
      setSelectedQualifications([]);
      onOpenChange(false);
    } catch (error) {
      console.error("Error creating rent agent:", error);
      toast.error("Failed to list AI agent", {
        description: "There was an error while creating your rent agent. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Common qualifications for AI agents from third parties
  const aiQualifications = [
    "GPT-4 Based", "Claude Powered", "Gemini Pro", "LLaMA Enhanced", "Fine-tuned Models",
    "Multi-modal AI", "RAG Enabled", "Vector Database", "HIPAA Compliant", "SOC 2 Certified",
    "API Integration", "Real-time Processing", "Machine Learning", "Deep Learning", 
    "Natural Language Processing", "Computer Vision"
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <Rocket className="h-6 w-6 text-brand-purple" />
            List Your Agent
          </DialogTitle>
          <DialogDescription>
            Share your custom agent with the community and earn $LOKA tokens.
            <div className="mt-2 p-2 bg-brand-purple/10 rounded border border-brand-purple/20 text-sm">
              <div className="flex items-center gap-2">
                <Coins className="h-4 w-4 text-brand-purple" />
                <span>
                  <strong>AI Agents:</strong> Listing fee of 20 LOKA tokens required.
                </span>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <Users className="h-4 w-4 text-blue-500" />
                <span>
                  <strong>Rent Agents:</strong> Third-party AI service providers.
                </span>
              </div>
            </div>
          </DialogDescription>
        </DialogHeader>

        <Tabs 
          defaultValue="ai" 
          value={activeTab} 
          onValueChange={(value) => setActiveTab(value as "ai" | "rent")}
          className="mb-4"
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="ai">AI Agent</TabsTrigger>
            <TabsTrigger value="rent">Rent Agent</TabsTrigger>
          </TabsList>
          
          <TabsContent value="ai">
            <Form {...aiForm}>
              <form onSubmit={aiForm.handleSubmit(onSubmitAI)} className="space-y-4">
                <FormField
                  control={aiForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Agent Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Code Genius" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={aiForm.control}
                  name="displayName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Creator Display Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Your display name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={aiForm.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Describe what your AI agent does and why it's useful..."
                          className="resize-none"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={aiForm.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a category" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {AI_CATEGORIES.map((category) => (
                            <SelectItem key={category} value={category}>
                              {category}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={aiForm.control}
                  name="githubUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>GitHub URL (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="https://github.com/yourusername/repository" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={aiForm.control}
                  name="price"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Price ($LOKA tokens)</FormLabel>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">{field.value} $LOKA</span>
                      </div>
                      <FormControl>
                        <Slider
                          min={10}
                          max={1000}
                          step={10}
                          onValueChange={(value) => field.onChange(value[0])}
                          value={[field.value]}
                          className="py-4"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end gap-2 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => onOpenChange(false)}
                    className="border-brand-purple/30"
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting} className="purple-gradient">
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    List AI Agent
                  </Button>
                </div>
              </form>
            </Form>
          </TabsContent>
          
          <TabsContent value="rent">
            <Form {...rentForm}>
              <form onSubmit={rentForm.handleSubmit(onSubmitRent)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={rentForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>AI Agent Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., LegalAI Assistant Pro" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={rentForm.control}
                    name="displayName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company/Provider Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., LegalTech Solutions" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={rentForm.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Describe your AI agent's capabilities, training data, and how it can help users..."
                          className="min-h-20"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={rentForm.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {RENT_CATEGORIES.map((category) => (
                              <SelectItem key={category} value={category}>
                                {category}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={rentForm.control}
                    name="experience"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Model/Technology</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., GPT-4 Based, Fine-tuned" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={rentForm.control}
                    name="location"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Deployment</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Cloud-based, Multi-region" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={rentForm.control}
                    name="availability"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Availability</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., 24/7 API Access, 99.9% Uptime" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={rentForm.control}
                  name="contactMethod"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Integration Method</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., REST API, SDK, Web Interface" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div>
                  <FormLabel>AI Capabilities (Optional)</FormLabel>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
                    {aiQualifications.map((qual) => (
                      <div key={qual} className="flex items-center space-x-2">
                        <Checkbox
                          id={qual}
                          checked={selectedQualifications.includes(qual)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedQualifications([...selectedQualifications, qual]);
                            } else {
                              setSelectedQualifications(selectedQualifications.filter(q => q !== qual));
                            }
                          }}
                        />
                        <label htmlFor={qual} className="text-sm">
                          {qual}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                <FormField
                  control={rentForm.control}
                  name="price"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Base Daily Rate ($LOKA tokens)</FormLabel>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">{field.value} $LOKA</span>
                      </div>
                      <FormControl>
                        <Slider
                          min={50}
                          max={1000}
                          step={10}
                          onValueChange={(value) => field.onChange(value[0])}
                          value={[field.value]}
                          className="py-4"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end gap-2 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => onOpenChange(false)}
                    className="border-brand-purple/30"
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting} className="purple-gradient">
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    List AI Agent
                  </Button>
                </div>
              </form>
            </Form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default CreateAgentDialog;