import MainLayout from "@/components/layout/MainLayout";
import { Gamepad } from "lucide-react";

const GamesPage = () => {
  return (
    <MainLayout>
      <div className="container max-w-7xl mx-auto py-8">
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Gamepad className="h-16 w-16 text-brand-purple mb-4" />
          <h1 className="text-3xl font-bold mb-4">Games Coming Soon</h1>
          <p className="text-gray-400 max-w-md">
            Our gaming section is currently under development. Check back soon for exciting games where you can earn $LOKA tokens and XP!
          </p>
        </div>
      </div>
    </MainLayout>
  );
};

export default GamesPage; 