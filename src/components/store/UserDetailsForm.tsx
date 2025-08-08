import React, { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { useWeb3 } from "@/contexts/PrivyWeb3Context";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, GiftIcon } from "lucide-react";
import SubmissionSuccessDialog from "./SubmissionSuccessDialog";

// Firebase config
import { getFirestore } from "firebase/firestore";
import { initializeApp } from "firebase/app";

// Firebase configuration from firebase.ts
const firebaseConfig = {
  apiKey: "AIzaSyCnDfjtEFJDEzp8hTLzbiiMl12UiO0Apwc",
  authDomain: "fir-auth-ccbfc.firebaseapp.com",
  projectId: "fir-auth-ccbfc",
  storageBucket: "fir-auth-ccbfc.firebasestorage.app",
  messagingSenderId: "506766226261",
  appId: "1:506766226261:web:dbfdcafb20bb5f3c2f75dc"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Form schema
const formSchema = z.object({
  name: z.string().min(2, {
    message: "Name must be at least 2 characters.",
  }),
  email: z.string().email({
    message: "Please enter a valid email address.",
  }),
});

type FormValues = z.infer<typeof formSchema>;

interface UserDetailsFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemName: string;
  itemId: string;
  giftCardCode: string;
  onSuccess: () => void;
}

const UserDetailsForm: React.FC<UserDetailsFormProps> = ({
  open,
  onOpenChange,
  itemName,
  itemId,
  giftCardCode,
  onSuccess,
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState("");
  const { user, address } = useWeb3();
  
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
    },
  });

  const onSubmit = async (data: FormValues) => {
    if (!user?.id) {
      toast.error("User not authenticated");
      return;
    }

    setIsSubmitting(true);
    
    try {
      // Create a document in the giftCardRedemptions collection
      const redemptionData = {
        userId: user.id,
        userWallet: address || user.id,
        name: data.name,
        email: data.email,
        itemId,
        itemName,
        giftCardCode,
        redemptionDate: new Date().toISOString(),
        fulfilled: false
      };
      
      // Use a document ID that combines user ID and timestamp for uniqueness
      const docId = `${user.id}-${Date.now()}`;
      const redemptionRef = doc(db, "giftCardRedemptions", docId);
      
      // Check if user already has pending redemptions for this item
      const userRedemptionsQuery = doc(db, "userRedemptions", user.id);
      let userRedemptionsData: { redemptions: Array<{
        redemptionId: string;
        itemId: string;
        itemName: string;
        giftCardCode: string;
        redemptionDate: string;
        email: string;
        fulfilled: boolean;
      }> } = { redemptions: [] };
      
      const userRedemptionsSnap = await getDoc(userRedemptionsQuery);
      if (userRedemptionsSnap.exists()) {
        userRedemptionsData = userRedemptionsSnap.data() as typeof userRedemptionsData;
      }
      
      // Add this redemption to the user's list
      userRedemptionsData.redemptions.push({
        redemptionId: docId,
        itemId,
        itemName,
        giftCardCode,
        redemptionDate: new Date().toISOString(),
        email: data.email,
        fulfilled: false
      });
      
      // Save both documents
      await Promise.all([
        setDoc(redemptionRef, redemptionData),
        setDoc(userRedemptionsQuery, userRedemptionsData)
      ]);
      
      // Store the submitted email for the success dialog
      setSubmittedEmail(data.email);
      
      // Close the form and show success dialog
      onOpenChange(false);
      setShowSuccessDialog(true);
      
      // Call onSuccess callback
      onSuccess();
    } catch (error) {
      console.error("Error submitting user details:", error);
      toast.error("Failed to submit details", {
        description: "Please try again later.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md bg-brand-dark-darker border-brand-purple/20 p-4">
          <DialogHeader className="pb-2">
            <DialogTitle className="text-lg flex items-center gap-2">
              <GiftIcon className="h-5 w-5 text-yellow-500" />
              Complete Your Redemption
            </DialogTitle>
            <DialogDescription className="text-gray-400 text-sm">
              Please provide your details to receive your {itemName} code.
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-gray-300">Full Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter your full name" {...field} className="bg-brand-dark-lighter border-gray-700" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-gray-300">Email Address</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter your email address" {...field} className="bg-brand-dark-lighter border-gray-700" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter className="pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={isSubmitting}
                  className="border-brand-purple/20"
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting} className="bg-yellow-600 hover:bg-yellow-700 text-white">
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Submitting
                    </>
                  ) : (
                    "Submit"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      {/* Success Dialog */}
      <SubmissionSuccessDialog
        open={showSuccessDialog}
        onOpenChange={setShowSuccessDialog}
        email={submittedEmail}
      />
    </>
  );
};

export default UserDetailsForm; 