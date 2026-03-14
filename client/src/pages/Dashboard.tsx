import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  FileText, 
  Heart, 
  Link, 
  Clock, 
  RefreshCw,
  TrendingUp,
  Users,
  Calendar as CalendarIcon,
  MessageCircle,
  Eye,
  BarChart3
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface RecentActivity {
  id: number;
  content: string;
  status: string;
  platforms: string[];
  createdAt: string;
}

export default function Dashboard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch analytics overview for real data
  const { data: analyticsOverview, isLoading: analyticsLoading } = useQuery({
    queryKey: ["/api/analytics/overview"],
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
  });

  // Fetch social accounts data
  const { data: socialAccounts, isLoading: accountsLoading } = useQuery({
    queryKey: ["/api/social-accounts"],
  });

  // Fetch recent activity data
  const { data: recentActivity, isLoading: activityLoading, refetch } = useQuery<RecentActivity[]>({
    queryKey: ["/api/dashboard/recent-activity"],
  });

  // Get Statistics mutation
  const getStatisticsMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/analytics/statistics", {});
      return await response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Statistics Updated",
        description: "Successfully fetched latest analytics from all connected platforms.",
      });
      // Invalidate and refetch analytics data
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/overview"] });
      console.log("Statistics data:", data);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to fetch statistics. Please try again.",
        variant: "destructive",
      });
      console.error("Get statistics error:", error);
    },
  });

  const isLoading = analyticsLoading || accountsLoading || activityLoading;

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">Social Dashboard</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Monitor your social media performance across 13 platforms
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <Button 
              onClick={() => getStatisticsMutation.mutate()} 
              variant="default"
              disabled={getStatisticsMutation.isPending}
            >
              {getStatisticsMutation.isPending ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <BarChart3 className="w-4 h-4 mr-2" />
              )}
              {getStatisticsMutation.isPending ? "Fetching..." : "Get Statistics"}
            </Button>
            <div className="flex items-center text-sm text-muted-foreground">
              <Clock className="w-4 h-4 mr-2" />
              Last updated: 2 mins ago
            </div>
          </div>
        </div>
      </header>

      <div className="p-6 space-y-6">
        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Followers</p>
                  <p className="text-2xl font-bold text-foreground mt-2">
                    {analyticsOverview?.totalFollowers?.toLocaleString() || 0}
                  </p>
                </div>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Users className="w-6 h-6 text-blue-600" />
                </div>
              </div>
              <div className="flex items-center mt-4">
                <span className="text-success text-sm font-medium">+12.5%</span>
                <span className="text-muted-foreground text-sm ml-2">vs last month</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Views</p>
                  <p className="text-2xl font-bold text-foreground mt-2">
                    {analyticsOverview?.totalViews?.toLocaleString() || "0"}
                  </p>
                </div>
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <Eye className="w-6 h-6 text-green-600" />
                </div>
              </div>
              <div className="flex items-center mt-4">
                <span className="text-success text-sm font-medium">+18.7%</span>
                <span className="text-muted-foreground text-sm ml-2">vs last month</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Connected Accounts</p>
                  <p className="text-2xl font-bold text-foreground mt-2">
                    {socialAccounts?.length || 0}
                  </p>
                </div>
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Link className="w-6 h-6 text-purple-600" />
                </div>
              </div>
              <div className="flex items-center mt-4">
                <span className="text-muted-foreground text-sm">13 platforms supported</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Posts</p>
                  <p className="text-2xl font-bold text-foreground mt-2">
                    {analyticsOverview?.totalPosts || 0}
                  </p>
                </div>
                <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <FileText className="w-6 h-6 text-yellow-600" />
                </div>
              </div>
              <div className="flex items-center mt-4">
                <span className="text-success text-sm font-medium">+8.3%</span>
                <span className="text-muted-foreground text-sm ml-2">vs last month</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Analytics and Platform Performance */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Performance Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Engagement Trends</span>
                <select className="text-sm border border-border rounded-lg px-3 py-2">
                  <option>Last 30 days</option>
                  <option>Last 7 days</option>
                  <option>Last 90 days</option>
                </select>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="w-full h-48 bg-gradient-to-r from-primary/10 to-secondary/10 rounded-lg flex items-center justify-center">
                <div className="text-center">
                  <TrendingUp className="w-12 h-12 text-primary mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Analytics Chart</p>
                  <p className="text-xs text-muted-foreground">Connect accounts to view data</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Platform Performance */}
          <Card>
            <CardHeader>
              <CardTitle>Platform Performance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  { platform: "Facebook", icon: "🔵", engagement: "12.4K", percentage: 80 },
                  { platform: "Instagram", icon: "🟣", engagement: "8.7K", percentage: 60 },
                  { platform: "X (Twitter)", icon: "🔷", engagement: "6.2K", percentage: 50 },
                  { platform: "LinkedIn", icon: "🔹", engagement: "4.1K", percentage: 40 },
                  { platform: "TikTok", icon: "⚫", engagement: "2.8K", percentage: 30 },
                ].map((item) => (
                  <div key={item.platform} className="flex items-center justify-between">
                    <div className="flex items-center">
                      <span className="mr-3">{item.icon}</span>
                      <span className="text-sm font-medium text-foreground">{item.platform}</span>
                    </div>
                    <div className="flex items-center">
                      <div className="w-24 bg-muted rounded-full h-2 mr-3">
                        <div 
                          className="bg-primary h-2 rounded-full" 
                          style={{ width: `${item.percentage}%` }}
                        ></div>
                      </div>
                      <span className="text-sm font-medium text-foreground">{item.engagement}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivity?.length ? (
                recentActivity.map((activity) => (
                  <div key={activity.id} className="flex items-start space-x-4 p-4 border border-border rounded-lg">
                    <div className="w-10 h-10 bg-success/10 rounded-full flex items-center justify-center">
                      <MessageCircle className="w-5 h-5 text-success" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground">
                        Post {activity.status === "published" ? "published" : "scheduled"} successfully
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {activity.content}
                      </p>  
                      <div className="flex items-center gap-2 mt-2">
                        {activity.platforms?.map((platform) => (
                          <Badge key={platform} variant="outline" className="text-xs">
                            {platform}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {new Date(activity.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <MessageCircle className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No recent activity</p>
                  <p className="text-xs text-muted-foreground">Your posts and activities will appear here</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
