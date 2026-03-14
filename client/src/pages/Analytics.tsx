import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  BarChart3, 
  RefreshCw, 
  Users, 
  Eye, 
  Heart, 
  MessageCircle,
  Share2,
  TrendingUp,
  Globe,
  User,
  Calendar
} from "lucide-react";

export default function Analytics() {
  const { toast } = useToast();
  const [selectedPlatform, setSelectedPlatform] = useState<string>("all");

  // Fetch analytics overview
  const { data: overview, isLoading: overviewLoading } = useQuery({
    queryKey: ["/api/analytics/overview"],
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
  });

  // Fetch platform analytics
  const { data: platformData, isLoading: platformLoading } = useQuery({
    queryKey: ["/api/analytics/platform", selectedPlatform === "all" ? undefined : selectedPlatform],
    enabled: selectedPlatform !== "all",
  });

  // Fetch audience demographics
  const { data: audienceData, isLoading: audienceLoading } = useQuery({
    queryKey: ["/api/analytics/audience", selectedPlatform === "all" ? undefined : selectedPlatform],
    enabled: selectedPlatform !== "all",
  });

  // Fetch business analytics
  const { data: businessData, isLoading: businessLoading } = useQuery({
    queryKey: ["/api/analytics/business", selectedPlatform === "all" ? undefined : selectedPlatform],
    enabled: selectedPlatform !== "all",
  });

  // Refresh analytics data
  const refreshMutation = useMutation({
    mutationFn: () => apiRequest("/api/analytics/fetch", "GET"),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/analytics"] });
      toast({
        title: "Analytics Updated",
        description: data.message || "Successfully fetched latest analytics data",
      });
    },
    onError: (error) => {
      toast({
        title: "Refresh Failed",
        description: error.message || "Failed to fetch analytics data",
        variant: "destructive",
      });
    },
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

  const formatNumber = (num: number | null | undefined) => {
    if (!num) return "0";
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toLocaleString();
  };

  const platforms = overview?.platformBreakdown || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Analytics</h1>
          <p className="text-muted-foreground">
            Comprehensive insights across all your social media platforms
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={() => getStatisticsMutation.mutate()}
            disabled={getStatisticsMutation.isPending}
            variant="default"
            className="gap-2"
          >
            {getStatisticsMutation.isPending ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <BarChart3 className="h-4 w-4" />
            )}
            {getStatisticsMutation.isPending ? "Fetching..." : "Get Statistics"}
          </Button>
          <Button
            onClick={() => refreshMutation.mutate()}
            disabled={refreshMutation.isPending}
            variant="outline"
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${refreshMutation.isPending ? "animate-spin" : ""}`} />
            Refresh Data
          </Button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Followers</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {overviewLoading ? "..." : formatNumber(overview?.totalFollowers)}
            </div>
            <p className="text-xs text-muted-foreground">
              Across {overview?.connectedPlatforms || 0} platforms
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Posts</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {overviewLoading ? "..." : formatNumber(overview?.totalPosts)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Views</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {overviewLoading ? "..." : formatNumber(overview?.totalViews)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Engagement</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {overviewLoading ? "..." : formatNumber((overview?.totalLikes || 0) + (overview?.totalComments || 0))}
            </div>
            <p className="text-xs text-muted-foreground">
              Likes + Comments
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Platform Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Platform Performance</CardTitle>
          <CardDescription>
            Follower count and engagement by platform
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {platforms.map((platform) => (
              <div key={platform.platform} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center space-x-3">
                  <Badge variant="outline" className="capitalize">
                    {platform.platform}
                  </Badge>
                  <div>
                    <p className="font-medium">{formatNumber(platform.followers)} followers</p>
                    <p className="text-sm text-muted-foreground">
                      {formatNumber(platform.posts)} posts • {formatNumber(platform.engagement)} engagement
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedPlatform(platform.platform)}
                >
                  View Details
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Platform Details Tabs */}
      <Tabs value={selectedPlatform} onValueChange={setSelectedPlatform}>
        <TabsList>
          <TabsTrigger value="all">All Platforms</TabsTrigger>
          {platforms.map((platform) => (
            <TabsTrigger key={platform.platform} value={platform.platform} className="capitalize">
              {platform.platform}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="all" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Overall Performance</CardTitle>
              <CardDescription>
                Combined metrics across all connected platforms
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Heart className="h-4 w-4 text-red-500" />
                    <span className="text-sm font-medium">Total Likes</span>
                  </div>
                  <p className="text-2xl font-bold">{formatNumber(overview?.totalLikes)}</p>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <MessageCircle className="h-4 w-4 text-blue-500" />
                    <span className="text-sm font-medium">Total Comments</span>
                  </div>
                  <p className="text-2xl font-bold">{formatNumber(overview?.totalComments)}</p>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Share2 className="h-4 w-4 text-green-500" />
                    <span className="text-sm font-medium">Connected Platforms</span>
                  </div>
                  <p className="text-2xl font-bold">{overview?.connectedPlatforms || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {platforms.map((platform) => (
          <TabsContent key={platform.platform} value={platform.platform} className="space-y-4">
            {/* Platform Analytics */}
            <Card>
              <CardHeader>
                <CardTitle className="capitalize">{platform.platform} Analytics</CardTitle>
                <CardDescription>
                  Detailed metrics for your {platform.platform} account
                </CardDescription>
              </CardHeader>
              <CardContent>
                {platformLoading ? (
                  <div className="text-center py-4">Loading platform data...</div>
                ) : platformData && platformData.length > 0 ? (
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {platformData.map((data) => (
                      <div key={data.id} className="space-y-4">
                        <div className="grid gap-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">Followers</span>
                            <span className="font-medium">{formatNumber(data.followersCount)}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">Following</span>
                            <span className="font-medium">{formatNumber(data.followingCount)}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">Posts</span>
                            <span className="font-medium">{formatNumber(data.postsCount)}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">Total Likes</span>
                            <span className="font-medium">{formatNumber(data.likesCount)}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">Total Comments</span>
                            <span className="font-medium">{formatNumber(data.commentsCount)}</span>
                          </div>
                          {data.viewsCount && (
                            <div className="flex items-center justify-between">
                              <span className="text-sm text-muted-foreground">Views</span>
                              <span className="font-medium">{formatNumber(data.viewsCount)}</span>
                            </div>
                          )}
                        </div>
                        {data.lastUpdated && (
                          <p className="text-xs text-muted-foreground">
                            Last updated: {new Date(data.lastUpdated).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-4 text-muted-foreground">
                    No analytics data available for this platform
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Audience Demographics */}
            <Card>
              <CardHeader>
                <CardTitle>Audience Demographics</CardTitle>
                <CardDescription>
                  Age, gender, and location breakdown of your audience
                </CardDescription>
              </CardHeader>
              <CardContent>
                {audienceLoading ? (
                  <div className="text-center py-4">Loading audience data...</div>
                ) : audienceData ? (
                  <div className="grid gap-6 md:grid-cols-3">
                    {/* Age Demographics */}
                    {audienceData.ages && audienceData.ages.length > 0 && (
                      <div>
                        <h3 className="font-medium mb-3 flex items-center gap-2">
                          <User className="h-4 w-4" />
                          Age Groups
                        </h3>
                        <div className="space-y-2">
                          {audienceData.ages.map((age, index) => (
                            <div key={index} className="flex items-center justify-between">
                              <span className="text-sm">{age.ageRange}</span>
                              <div className="flex items-center gap-2">
                                <Progress value={age.percentage} className="w-16 h-2" />
                                <span className="text-sm font-medium w-8">{age.percentage}%</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Gender Demographics */}
                    {audienceData.genders && audienceData.genders.length > 0 && (
                      <div>
                        <h3 className="font-medium mb-3 flex items-center gap-2">
                          <Users className="h-4 w-4" />
                          Gender
                        </h3>
                        <div className="space-y-2">
                          {audienceData.genders.map((gender, index) => (
                            <div key={index} className="flex items-center justify-between">
                              <span className="text-sm capitalize">{gender.gender}</span>
                              <div className="flex items-center gap-2">
                                <Progress value={gender.percentage} className="w-16 h-2" />
                                <span className="text-sm font-medium w-8">{gender.percentage}%</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Country Demographics */}
                    {audienceData.countries && audienceData.countries.length > 0 && (
                      <div>
                        <h3 className="font-medium mb-3 flex items-center gap-2">
                          <Globe className="h-4 w-4" />
                          Top Countries
                        </h3>
                        <div className="space-y-2">
                          {audienceData.countries.slice(0, 5).map((country, index) => (
                            <div key={index} className="flex items-center justify-between">
                              <span className="text-sm">{country.country}</span>
                              <div className="flex items-center gap-2">
                                <Progress value={country.percentage} className="w-16 h-2" />
                                <span className="text-sm font-medium w-8">{country.percentage}%</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-4 text-muted-foreground">
                    No audience data available for this platform
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Business Analytics */}
            {businessData && businessData.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Business Insights</CardTitle>
                  <CardDescription>
                    Customer actions and business metrics
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {businessData.map((data) => (
                      <div key={data.id} className="grid gap-2">
                        {data.websiteClicks && (
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">Website Clicks</span>
                            <span className="font-medium">{formatNumber(data.websiteClicks)}</span>
                          </div>
                        )}
                        {data.callClicks && (
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">Call Clicks</span>
                            <span className="font-medium">{formatNumber(data.callClicks)}</span>
                          </div>
                        )}
                        {data.directionRequests && (
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">Direction Requests</span>
                            <span className="font-medium">{formatNumber(data.directionRequests)}</span>
                          </div>
                        )}
                        {data.conversations && (
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">Conversations</span>
                            <span className="font-medium">{formatNumber(data.conversations)}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}