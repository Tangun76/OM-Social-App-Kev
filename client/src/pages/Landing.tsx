import { Button } from "@/components/ui/button";
import { Share2, Calendar, MessageCircle, BarChart3 } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-4xl mx-auto text-center">
        <div className="mb-8">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            SocialFlow
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Manage all your social media accounts from one powerful dashboard
          </p>
          
          <Button 
            size="lg"
            onClick={() => window.location.href = '/api/login'}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 text-lg"
          >
            Sign in with Replit
          </Button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mt-12">
          <div className="bg-white p-6 rounded-lg shadow-lg">
            <Share2 className="h-10 w-10 text-indigo-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-center mb-2">Multi-Platform Publishing</h3>
            <p className="text-gray-600 text-center">
              Post to 13+ social platforms including Facebook, Instagram, Twitter, and LinkedIn simultaneously
            </p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-lg">
            <Calendar className="h-10 w-10 text-indigo-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-center mb-2">Smart Scheduling</h3>
            <p className="text-gray-600 text-center">
              Schedule your content in advance with our intuitive calendar interface
            </p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-lg">
            <MessageCircle className="h-10 w-10 text-indigo-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-center mb-2">Unified Inbox</h3>
            <p className="text-gray-600 text-center">
              Manage all comments and messages from different platforms in one place
            </p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-lg">
            <BarChart3 className="h-10 w-10 text-indigo-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-center mb-2">Analytics Dashboard</h3>
            <p className="text-gray-600 text-center">
              Track engagement, reach, and performance across all your social accounts
            </p>
          </div>
        </div>

        <div className="mt-12 text-gray-500">
          <p>Powered by Ayrshare API • Secure • Easy to use</p>
        </div>
      </div>
    </div>
  );
}