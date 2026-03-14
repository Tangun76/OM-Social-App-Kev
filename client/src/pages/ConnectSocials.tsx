import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { 
  Link2, 
  Unlink, 
  Check, 
  AlertCircle, 
  RefreshCw,
  Settings,
  Shield,
  Users,
  TrendingUp,
  ExternalLink,
  Info
} from "lucide-react";
import { SUPPORTED_PLATFORMS } from "@/lib/ayrshare";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

interface SocialAccount {
  id: number;
  platform: string;
  accountId: string;
  accountName: string;
  isConnected: boolean;
  accessToken?: string;
  createdAt: string;
}

export default function ConnectSocialsPage() {
  const [connecting, setConnecting] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: socialAccounts, isLoading } = useQuery<SocialAccount[]>({
    queryKey: ["/api/social-accounts"],
  });

  const { data: user } = useQuery({
    queryKey: ["/api/auth/user"],
  });

  const createSocialProfileMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/create-social-profile");
    },
    onSuccess: (data) => {
      toast({
        title: "Social Profile Created",
        description: `Profile "${data.title}" has been created successfully.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create social profile",
        variant: "destructive",
      });
    },
  });

  const refreshStatusMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("GET", "/api/refresh-status");
    },
    onSuccess: (data: any) => {
      toast({
        title: "Status Refreshed",
        description: data.message || "Successfully refreshed connected accounts",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/social-accounts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    },
    onError: (error: any) => {
      toast({
        title: "Refresh Failed",
        description: error.message || "Failed to refresh status",
        variant: "destructive",
      });
    },
  });

  const connectAccountsMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/generate-jwt");
      return response.json();
    },
    onSuccess: (data: any) => {
      console.log('JWT Generation Response:', data);
      const redirectUrl = data.ssoUrl || data.url;
      
      if (data.success && redirectUrl) {
        // Open the SSO URL in a new tab
        window.open(redirectUrl, '_blank');
        toast({
          title: "Redirecting",
          description: "Opening social account connection page...",
        });
      } else {
        console.error('Invalid response - missing ssoUrl/url:', data);
        throw new Error('Invalid response from server');
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to generate connection link",
        variant: "destructive",
      });
    },
  });

  const connectAccountMutation = useMutation({
    mutationFn: async (platform: string) => {
      return apiRequest("POST", "/api/social-accounts/connect", { platform });
    },
    onSuccess: (data, platform) => {
      queryClient.invalidateQueries({ queryKey: ["/api/social-accounts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/metrics"] });
      setConnecting(null);
      toast({
        title: "Account connected successfully!",
        description: `Your ${platform} account has been connected and is ready to use.`,
      });
    },
    onError: (error: any, platform) => {
      setConnecting(null);
      toast({
        title: "Connection failed",
        description: `Failed to connect ${platform} account. Please try again.`,
        variant: "destructive",
      });
    },
  });

  const disconnectAccountMutation = useMutation({
    mutationFn: async (accountId: number) => {
      return apiRequest("DELETE", `/api/social-accounts/${accountId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/social-accounts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/metrics"] });
      toast({
        title: "Account disconnected",
        description: "The social media account has been disconnected successfully.",
      });
    },
  });

  const toggleAccountMutation = useMutation({
    mutationFn: async ({ accountId, isConnected }: { accountId: number; isConnected: boolean }) => {
      return apiRequest("PATCH", `/api/social-accounts/${accountId}`, { isConnected });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/social-accounts"] });
    },
  });

  const handleConnect = (platform: string) => {
    setConnecting(platform);
    // Simulate OAuth flow
    setTimeout(() => {
      connectAccountMutation.mutate(platform);
    }, 2000);
  };

  const getConnectedAccount = (platformId: string) => {
    return socialAccounts?.find(account => account.platform === platformId);
  };

  const getConnectionStatus = (platformId: string) => {
    const account = getConnectedAccount(platformId);
    if (!account) return 'disconnected';
    return 'connected'; // If account exists in DB, it's connected
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'connected':
        return <Badge variant="secondary" className="bg-success/10 text-success border-success/20">Connected</Badge>;
      case 'disabled':
        return <Badge variant="outline" className="border-yellow-500 text-yellow-700">Disabled</Badge>;
      default:
        return <Badge variant="outline" className="border-muted-foreground text-muted-foreground">Not Connected</Badge>;
    }
  };

  const connectedCount = socialAccounts?.length || 0;
  const totalPlatforms = SUPPORTED_PLATFORMS.length;

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-48 bg-gray-200 rounded-xl"></div>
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
            <h1 className="text-2xl font-semibold text-foreground">Connect Social Accounts</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Connect your social media accounts to publish and manage content across platforms
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-sm text-muted-foreground">
              {connectedCount} of {totalPlatforms} platforms connected
            </div>
            {!user?.ayrshareProfileKey ? (
              <Button 
                onClick={() => createSocialProfileMutation.mutate()}
                disabled={createSocialProfileMutation.isPending}
                className="bg-primary hover:bg-primary/90"
              >
                {createSocialProfileMutation.isPending ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Users className="w-4 h-4 mr-2" />
                    Create Social Profile
                  </>
                )}
              </Button>
            ) : (
              <Button 
                onClick={() => connectAccountsMutation.mutate()}
                disabled={connectAccountsMutation.isPending}
                className="bg-secondary hover:bg-secondary/90"
              >
                {connectAccountsMutation.isPending ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <Link2 className="w-4 h-4 mr-2" />
                    Connect Accounts
                  </>
                )}
              </Button>
            )}
            <Button 
              variant="outline" 
              onClick={() => refreshStatusMutation.mutate()}
              disabled={refreshStatusMutation.isPending}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${refreshStatusMutation.isPending ? 'animate-spin' : ''}`} />
              {refreshStatusMutation.isPending ? 'Refreshing...' : 'Refresh Status'}
            </Button>
          </div>
        </div>
      </header>

      <div className="p-6 space-y-6">
        {/* Connection Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="border-l-4 border-l-success">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-success-foreground">Connected Accounts</p>
                  <p className="text-2xl font-bold text-success mt-1">{connectedCount}</p>
                </div>
                <Check className="w-8 h-8 text-success" />
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Active social media connections
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-primary">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-primary-foreground">Total Reach</p>
                  <p className="text-2xl font-bold text-primary mt-1">2.4M</p>
                </div>
                <Users className="w-8 h-8 text-primary" />
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Combined follower count
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-secondary">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-secondary-foreground">Avg. Engagement</p>
                  <p className="text-2xl font-bold text-secondary mt-1">4.8%</p>
                </div>
                <TrendingUp className="w-8 h-8 text-secondary" />
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Across connected platforms
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Security Notice */}
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="p-4">
            <div className="flex items-start space-x-3">
              <Shield className="w-5 h-5 text-blue-600 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-blue-900">Secure OAuth Integration</p>
                <p className="text-sm text-blue-800 mt-1">
                  We use secure OAuth 2.0 authentication to connect your accounts. Your login credentials are never stored on our servers.
                  You can revoke access at any time from your account settings.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Platform Connections */}
        <Card>
          <CardHeader>
            <CardTitle>Available Social Platforms</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {SUPPORTED_PLATFORMS
                .sort((a, b) => {
                  // Sort connected platforms first
                  const aConnected = getConnectionStatus(a.id) === 'connected';
                  const bConnected = getConnectionStatus(b.id) === 'connected';
                  if (aConnected && !bConnected) return -1;
                  if (!aConnected && bConnected) return 1;
                  return 0;
                })
                .map((platform) => {
                const account = getConnectedAccount(platform.id);
                const status = getConnectionStatus(platform.id);
                const isConnecting = connecting === platform.id;

                return (
                  <Card key={platform.id} className="relative overflow-hidden">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-white ${
                            status === 'connected' ? 'bg-success' : 
                            status === 'disabled' ? 'bg-yellow-500' : 'bg-muted'
                          }`}>
                            <i className={`${platform.icon} text-xl ${status === 'connected' ? 'text-white' : platform.color}`}></i>
                          </div>
                          <div>
                            <h3 className="font-semibold text-foreground">{platform.name}</h3>
                            {account && (
                              <p className="text-sm text-muted-foreground">@{account.accountName}</p>
                            )}
                          </div>
                        </div>
                        {getStatusBadge(status)}
                      </div>

                      {account ? (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">Account Status</span>
                            <Switch
                              checked={account.isConnected}
                              onCheckedChange={(checked) => 
                                toggleAccountMutation.mutate({ 
                                  accountId: account.id, 
                                  isConnected: checked 
                                })
                              }
                            />
                          </div>
                          
                          <div className="text-xs text-muted-foreground">
                            Connected on {new Date(account.createdAt).toLocaleDateString()}
                          </div>

                          <div className="flex space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => disconnectAccountMutation.mutate(account.id)}
                              disabled={disconnectAccountMutation.isPending}
                            >
                              <Unlink className="w-3 h-3 mr-1" />
                              Disconnect
                            </Button>
                            <Button variant="ghost" size="sm">
                              <Settings className="w-3 h-3 mr-1" />
                              Settings
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <p className="text-sm text-muted-foreground">
                            Connect your {platform.name} account to start publishing content and managing interactions.
                          </p>
                          
                          <Button
                            onClick={() => handleConnect(platform.id)}
                            disabled={isConnecting}
                            className="w-full"
                          >
                            {isConnecting ? (
                              <>
                                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                                Connecting...
                              </>
                            ) : (
                              <>
                                <Link2 className="w-4 h-4 mr-2" />
                                Connect {platform.name}
                              </>
                            )}
                          </Button>

                          <div className="flex items-center justify-center space-x-1 text-xs text-muted-foreground">
                            <ExternalLink className="w-3 h-3" />
                            <span>Opens in new window</span>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Help & FAQ */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Info className="w-5 h-5 mr-2" />
              Frequently Asked Questions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <h4 className="font-medium text-foreground mb-2">Why do I need to connect my social accounts?</h4>
                <p className="text-sm text-muted-foreground">
                  Connecting your accounts allows SocialFlow to publish posts, retrieve analytics, and manage comments and messages on your behalf across multiple platforms.
                </p>
              </div>
              
              <div>
                <h4 className="font-medium text-foreground mb-2">Is my data secure?</h4>
                <p className="text-sm text-muted-foreground">
                  Yes, we use industry-standard OAuth 2.0 authentication. Your passwords are never stored on our servers, and you can revoke access at any time.
                </p>
              </div>
              
              <div>
                <h4 className="font-medium text-foreground mb-2">Can I disconnect accounts anytime?</h4>
                <p className="text-sm text-muted-foreground">
                  Absolutely! You can disconnect any account at any time from this page, or disable posting while keeping the connection active.
                </p>
              </div>

              <div>
                <h4 className="font-medium text-foreground mb-2">What permissions do you request?</h4>
                <p className="text-sm text-muted-foreground">
                  We only request the minimum permissions needed: post publishing, reading comments/messages, and basic analytics. We never request access to private messages or sensitive data.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}