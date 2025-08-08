import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import { Web3ProviderWrapper } from "@/contexts/PrivyWeb3Context";
import { TaskProvider } from "@/contexts/TaskContext";
import { PrivyProvider } from "@/contexts/PrivyContext";

import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import Leaderboard from "./pages/Leaderboard";
import AboutPage from "./pages/AboutPage";
import NotFound from "./pages/NotFound";
import ZappyChat from "./pages/ZappyChat";
import UserProfile from "./pages/UserProfile";
import ContestsPage from "./pages/ContestsPage";
import MarketplacePage from "./pages/MarketplacePage";
import StorePage from "./pages/StorePage";
import GamesPage from "./pages/GamesPage";
import SponsorDashboard from "./pages/SponsorDashboard";
import ContestQuizPage from "./pages/ContestQuizPage";
import TaskVerification from "./components/tasks/TaskVerification";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <PrivyProvider>
        <Web3ProviderWrapper>
          <TaskProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/leaderboard" element={<Leaderboard />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contests" element={<ContestsPage />} />
                <Route path="/contests/quiz" element={<ContestQuizPage />} />
                <Route path="/contests/leaderboard/:contestId" element={<ContestQuizPage leaderboardOnly={true} />} />
                <Route path="/chat" element={<ZappyChat />} />
                <Route path="/profile" element={<UserProfile />} />
                <Route path="/marketplace" element={<MarketplacePage />} />
                <Route path="/store" element={<StorePage />} />
                <Route path="/games" element={<GamesPage />} />
                <Route path="/sponsor" element={<SponsorDashboard />} />
                <Route path="/test-verification" element={<TaskVerification />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
          </TaskProvider>
        </Web3ProviderWrapper>
      </PrivyProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;