import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { 
  ClipboardList, 
  FileText, 
  Shield, 
  Database, 
  Cpu, 
  Globe, 
  Scale, 
  BarChart, 
  Clock, 
  Users, 
  Rocket,
  ChevronRight
} from "lucide-react";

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
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";

// Define the form schema for AI Agent proposals
const aiProposalSchema = z.object({
  companyName: z.string().min(2, { message: "Company name is required" }),
  companyWebsite: z.string().url({ message: "Please enter a valid URL" }).optional().or(z.literal("")),
  contactPerson: z.string().min(2, { message: "Contact person name is required" }),
  contactEmail: z.string().email({ message: "Please enter a valid email" }),
  agentPurpose: z.string().min(20, { message: "Please provide a detailed purpose (min 20 chars)" }),
  targetAudience: z.string().min(10, { message: "Target audience is required" }),
  technicalSpecifications: z.string().min(20, { message: "Technical details are required" }),
  apiEndpoint: z.string().url({ message: "Please enter a valid API endpoint URL" }).optional().or(z.literal("")),
  apiDocumentation: z.string().url({ message: "Please enter a valid documentation URL" }).optional().or(z.literal("")),
  integrationCode: z.string().optional(),
  pricingModel: z.string().min(1, { message: "Please select a pricing model" }),
  supportOffered: z.string().min(10, { message: "Support details are required" }),
  dataPrivacyCompliance: z.string().min(1, { message: "Please select compliance status" }),
  termsAccepted: z.boolean().refine(val => val === true, { message: "You must accept the terms" })
});

// Define the form schema for Rent Agent proposals
const rentProposalSchema = z.object({
  companyName: z.string().min(2, { message: "Company name is required" }),
  companyWebsite: z.string().url({ message: "Please enter a valid URL" }).optional().or(z.literal("")),
  contactPerson: z.string().min(2, { message: "Contact person name is required" }),
  contactEmail: z.string().email({ message: "Please enter a valid email" }),
  serviceDescription: z.string().min(20, { message: "Please provide a detailed service description" }),
  expertiseAreas: z.string().min(10, { message: "Areas of expertise are required" }),
  teamSize: z.string().min(1, { message: "Team size information is required" }),
  availabilityDetails: z.string().min(10, { message: "Availability details are required" }),
  rateStructure: z.string().min(1, { message: "Please select a rate structure" }),
  apiEndpoint: z.string().url({ message: "Please enter a valid API endpoint URL" }).optional().or(z.literal("")),
  webhookUrl: z.string().url({ message: "Please enter a valid webhook URL" }).optional().or(z.literal("")),
  integrationCode: z.string().optional(),
  previousClients: z.string().optional(),
  contractTerms: z.string().min(10, { message: "Contract terms are required" }),
  termsAccepted: z.boolean().refine(val => val === true, { message: "You must accept the terms" })
});

interface AgentProposalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onProposalAccepted: (agentType: "ai" | "rent", data: any) => void;
}

type AIProposalValues = z.infer<typeof aiProposalSchema>;
type RentProposalValues = z.infer<typeof rentProposalSchema>;

const AgentProposalDialog: React.FC<AgentProposalDialogProps> = ({
  open,
  onOpenChange,
  onProposalAccepted
}) => {
  const [activeTab, setActiveTab] = useState<"ai" | "rent">("ai");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Initialize AI proposal form
  const aiProposalForm = useForm<AIProposalValues>({
    resolver: zodResolver(aiProposalSchema),
    defaultValues: {
      companyName: "",
      companyWebsite: "",
      contactPerson: "",
      contactEmail: "",
      agentPurpose: "",
      targetAudience: "",
      technicalSpecifications: "",
      apiEndpoint: "",
      apiDocumentation: "",
      integrationCode: "",
      pricingModel: "",
      supportOffered: "",
      dataPrivacyCompliance: "",
      termsAccepted: false
    }
  });

  // Initialize Rent proposal form
  const rentProposalForm = useForm<RentProposalValues>({
    resolver: zodResolver(rentProposalSchema),
    defaultValues: {
      companyName: "",
      companyWebsite: "",
      contactPerson: "",
      contactEmail: "",
      serviceDescription: "",
      expertiseAreas: "",
      teamSize: "",
      availabilityDetails: "",
      rateStructure: "",
      apiEndpoint: "",
      webhookUrl: "",
      integrationCode: "",
      previousClients: "",
      contractTerms: "",
      termsAccepted: false
    }
  });

  const onSubmitAIProposal = async (data: AIProposalValues) => {
    setIsSubmitting(true);
    try {
      // Simulate API call or validation
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Pass the data to the parent component
      onProposalAccepted("ai", data);
      
      // Reset the form
      aiProposalForm.reset();
      
    } catch (error) {
      console.error("Error submitting AI agent proposal:", error);
      toast.error("Failed to submit proposal", {
        description: "Please try again or contact support."
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const onSubmitRentProposal = async (data: RentProposalValues) => {
    setIsSubmitting(true);
    try {
      // Simulate API call or validation
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Pass the data to the parent component
      onProposalAccepted("rent", data);
      
      // Reset the form
      rentProposalForm.reset();
      
    } catch (error) {
      console.error("Error submitting Rent agent proposal:", error);
      toast.error("Failed to submit proposal", {
        description: "Please try again or contact support."
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <ClipboardList className="h-6 w-6 text-brand-purple" />
            Agent Listing Proposal
          </DialogTitle>
          <DialogDescription>
            Please provide detailed information about your agent offering to ensure it meets our marketplace standards.
          </DialogDescription>
        </DialogHeader>

        <Tabs 
          defaultValue="ai" 
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as "ai" | "rent")}
          className="mb-4"
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="ai">AI Agent Proposal</TabsTrigger>
            <TabsTrigger value="rent">Rent Agent Proposal</TabsTrigger>
          </TabsList>
          
          {/* AI Agent Proposal Form */}
          <TabsContent value="ai">
            <div className="p-4 mb-4 bg-brand-purple/10 rounded-md border border-brand-purple/20">
              <h3 className="text-lg font-medium mb-2 flex items-center gap-2">
                <Cpu className="h-5 w-5 text-brand-purple" />
                AI Agent Proposal Guidelines
              </h3>
              <p className="text-sm text-gray-400 mb-2">
                AI Agents on our marketplace should provide valuable automated services to users. Your proposal should clearly outline:
              </p>
              <ul className="text-sm text-gray-400 space-y-1 ml-6 list-disc">
                <li>Technical specifications and capabilities of your AI</li>
                <li>Integration requirements and API documentation</li>
                <li>Data handling practices and privacy compliance</li>
                <li>Pricing model and support offerings</li>
              </ul>
              
              <h4 className="text-sm font-medium mt-3 mb-1 text-brand-purple">Required Code Changes:</h4>
              <div className="bg-gray-800/50 p-2 rounded-md text-xs font-mono text-gray-300 overflow-x-auto">
                <pre>{`// 1. Create a TaskFi connector in your codebase
import { TaskFiConnector } from '@taskfi/sdk';

// 2. Initialize with your agent credentials
const taskfi = new TaskFiConnector({
  agentId: 'your_agent_id',
  apiKey: 'your_api_key',
  endpoint: 'https://api.youragent.com/v1'
});

// 3. Implement the required webhook handlers
app.post('/taskfi/webhook', async (req, res) => {
  const { event, data } = req.body;
  
  if (event === 'agent.request') {
    // Process agent request
    const result = await yourAgent.process(data.input);
    return res.json({ success: true, output: result });
  }
  
  res.status(400).json({ error: 'Unsupported event' });
});`}</pre>
              </div>
            </div>

            <Form {...aiProposalForm}>
              <form onSubmit={aiProposalForm.handleSubmit(onSubmitAIProposal)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={aiProposalForm.control}
                    name="companyName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Acme AI Solutions" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={aiProposalForm.control}
                    name="companyWebsite"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company Website</FormLabel>
                        <FormControl>
                          <Input placeholder="https://example.com" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={aiProposalForm.control}
                    name="contactPerson"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Contact Person</FormLabel>
                        <FormControl>
                          <Input placeholder="John Smith" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={aiProposalForm.control}
                    name="contactEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Contact Email</FormLabel>
                        <FormControl>
                          <Input placeholder="contact@example.com" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <Separator className="my-4" />

                <FormField
                  control={aiProposalForm.control}
                  name="agentPurpose"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Agent Purpose & Functionality</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Describe what your AI agent does and how it benefits users..." 
                          className="min-h-[100px]"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={aiProposalForm.control}
                  name="targetAudience"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Target Audience</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Who is your AI agent designed for? What problems does it solve for them?" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={aiProposalForm.control}
                  name="technicalSpecifications"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Technical Specifications</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Describe the technology stack, models used, and technical requirements..." 
                          className="min-h-[100px]"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={aiProposalForm.control}
                  name="apiEndpoint"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>API Endpoint (if applicable)</FormLabel>
                      <FormControl>
                        <Input placeholder="https://api.youragent.com/v1" {...field} />
                      </FormControl>
                      <FormDescription>
                        If your AI agent has an API, provide the base endpoint URL
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={aiProposalForm.control}
                  name="apiDocumentation"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>API Documentation URL</FormLabel>
                      <FormControl>
                        <Input placeholder="https://docs.youragent.com" {...field} />
                      </FormControl>
                      <FormDescription>
                        Link to your API documentation or developer portal
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={aiProposalForm.control}
                  name="integrationCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Integration Code Sample</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="// Example code for integrating with your agent
const agent = new YourAgent({
  apiKey: 'YOUR_API_KEY',
  endpoint: 'https://api.youragent.com/v1'
});

// Make a request
const response = await agent.query({
  prompt: 'Your prompt here'
});" 
                          className="min-h-[150px] font-mono text-sm"
                          {...field} 
                        />
                      </FormControl>
                      <FormDescription>
                        Provide a code snippet showing how to integrate with your agent
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={aiProposalForm.control}
                    name="pricingModel"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Pricing Model</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select pricing model" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="one-time">One-time Purchase</SelectItem>
                            <SelectItem value="subscription">Subscription</SelectItem>
                            <SelectItem value="usage-based">Usage-based</SelectItem>
                            <SelectItem value="freemium">Freemium</SelectItem>
                            <SelectItem value="custom">Custom Pricing</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={aiProposalForm.control}
                    name="dataPrivacyCompliance"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Data Privacy Compliance</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select compliance status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="gdpr">GDPR Compliant</SelectItem>
                            <SelectItem value="ccpa">CCPA Compliant</SelectItem>
                            <SelectItem value="hipaa">HIPAA Compliant</SelectItem>
                            <SelectItem value="multiple">Multiple Compliance Standards</SelectItem>
                            <SelectItem value="in-progress">Compliance In Progress</SelectItem>
                            <SelectItem value="none">No Specific Compliance</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={aiProposalForm.control}
                  name="supportOffered"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Support Offered</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Describe the support options available to users..." 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Separator className="my-4" />

                <FormField
                  control={aiProposalForm.control}
                  name="termsAccepted"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>
                          I accept the terms and conditions for listing on the marketplace
                        </FormLabel>
                        <FormDescription>
                          By checking this box, you agree to our marketplace listing policies, revenue sharing model, and service standards.
                        </FormDescription>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => onOpenChange(false)}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    className="purple-gradient"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Submitting..." : "Continue to Listing"}
                    {!isSubmitting && <ChevronRight className="ml-2 h-4 w-4" />}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </TabsContent>
          
          {/* Rent Agent Proposal Form */}
          <TabsContent value="rent">
            <div className="p-4 mb-4 bg-blue-500/10 rounded-md border border-blue-500/20">
              <h3 className="text-lg font-medium mb-2 flex items-center gap-2">
                <Users className="h-5 w-5 text-blue-500" />
                Rent Agent Proposal Guidelines
              </h3>
              <p className="text-sm text-gray-400 mb-2">
                Rent Agents provide professional services to users. Your proposal should clearly outline:
              </p>
              <ul className="text-sm text-gray-400 space-y-1 ml-6 list-disc">
                <li>Service offerings and areas of expertise</li>
                <li>Team composition and qualifications</li>
                <li>Availability and response times</li>
                <li>Rate structure and contract terms</li>
              </ul>
              
              <h4 className="text-sm font-medium mt-3 mb-1 text-blue-400">Required Integration Setup:</h4>
              <div className="bg-gray-800/50 p-2 rounded-md text-xs font-mono text-gray-300 overflow-x-auto">
                <pre>{`// 1. Set up the TaskFi service connector in your backend
import { TaskFiServiceConnector } from '@taskfi/services-sdk';

// 2. Initialize with your service credentials
const taskfiService = new TaskFiServiceConnector({
  serviceId: 'your_service_id',
  apiKey: 'your_api_key',
});

// 3. Implement the required webhook endpoint
app.post('/taskfi/service-webhook', async (req, res) => {
  const { type, requestId, clientData } = req.body;
  
  // Log the incoming service request
  console.log(\`New \${type} request: \${requestId}\`);
  
  // Update service status in your system
  await yourSystem.createServiceRequest({
    requestId,
    clientData,
    status: 'received'
  });
  
  // Acknowledge receipt
  res.json({ 
    success: true, 
    estimatedResponseTime: '24h'
  });
});`}</pre>
              </div>
            </div>

            <Form {...rentProposalForm}>
              <form onSubmit={rentProposalForm.handleSubmit(onSubmitRentProposal)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={rentProposalForm.control}
                    name="companyName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Acme Professional Services" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={rentProposalForm.control}
                    name="companyWebsite"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company Website</FormLabel>
                        <FormControl>
                          <Input placeholder="https://example.com" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={rentProposalForm.control}
                    name="contactPerson"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Contact Person</FormLabel>
                        <FormControl>
                          <Input placeholder="Jane Smith" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={rentProposalForm.control}
                    name="contactEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Contact Email</FormLabel>
                        <FormControl>
                          <Input placeholder="contact@example.com" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <Separator className="my-4" />

                <FormField
                  control={rentProposalForm.control}
                  name="serviceDescription"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Service Description</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Describe the professional services you offer..." 
                          className="min-h-[100px]"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={rentProposalForm.control}
                  name="expertiseAreas"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Areas of Expertise</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="List your team's core competencies and expertise..." 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={rentProposalForm.control}
                    name="teamSize"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Team Size & Composition</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., 5 developers, 2 designers" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={rentProposalForm.control}
                    name="rateStructure"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Rate Structure</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select rate structure" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="hourly">Hourly Rate</SelectItem>
                            <SelectItem value="daily">Daily Rate</SelectItem>
                            <SelectItem value="project-based">Project-based</SelectItem>
                            <SelectItem value="retainer">Monthly Retainer</SelectItem>
                            <SelectItem value="custom">Custom Structure</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={rentProposalForm.control}
                  name="availabilityDetails"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Availability Details</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Describe your team's availability, response times, and working hours..." 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={rentProposalForm.control}
                  name="apiEndpoint"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>API Endpoint (if applicable)</FormLabel>
                      <FormControl>
                        <Input placeholder="https://api.yourservice.com/v1" {...field} />
                      </FormControl>
                      <FormDescription>
                        If your service has an API, provide the base endpoint URL
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={rentProposalForm.control}
                  name="webhookUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Webhook URL (if applicable)</FormLabel>
                      <FormControl>
                        <Input placeholder="https://yourservice.com/webhook" {...field} />
                      </FormControl>
                      <FormDescription>
                        URL for receiving notifications and callbacks
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={rentProposalForm.control}
                  name="integrationCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Integration Code Sample</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="// Example code for integrating with your service
const client = new YourServiceClient({
  apiKey: 'YOUR_API_KEY',
  endpoint: 'https://api.yourservice.com/v1'
});

// Request service
const response = await client.requestService({
  type: 'consultation',
  details: 'Project requirements discussion'
});" 
                          className="min-h-[150px] font-mono text-sm"
                          {...field} 
                        />
                      </FormControl>
                      <FormDescription>
                        Provide a code snippet showing how to integrate with your service
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={rentProposalForm.control}
                  name="previousClients"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Previous Clients & Experience (Optional)</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="List relevant past clients and projects..." 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={rentProposalForm.control}
                  name="contractTerms"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contract Terms</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Outline your standard contract terms, cancellation policy, etc..." 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Separator className="my-4" />

                <FormField
                  control={rentProposalForm.control}
                  name="termsAccepted"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>
                          I accept the terms and conditions for listing on the marketplace
                        </FormLabel>
                        <FormDescription>
                          By checking this box, you agree to our marketplace listing policies, commission structure, and service quality standards.
                        </FormDescription>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => onOpenChange(false)}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    className="purple-gradient"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Submitting..." : "Continue to Listing"}
                    {!isSubmitting && <ChevronRight className="ml-2 h-4 w-4" />}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default AgentProposalDialog;