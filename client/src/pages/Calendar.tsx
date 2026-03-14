import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { CalendarDays, RefreshCw, Clock, CheckCircle, XCircle, AlertCircle, Share2, Grid3X3, List } from 'lucide-react';
import { FullScreenCalendar } from '@/components/ui/fullscreen-calendar';
import { format } from 'date-fns';

interface PostHistory {
  id: number;
  userId: string;
  ayrshareId: string;
  refId: string | null;
  post: string;
  platforms: string[];
  mediaUrls: string[];
  urls: string[];
  type: string;
  scheduleDate: string | null;
  created: string;
  status: string;
  approved: boolean | null;
  approvedBy: string | null;
  approvedDate: string | null;
  rejectedBy: string | null;
  rejectedDate: string | null;
  requiresApproval: boolean;
  notes: string | null;
  profileTitle: string | null;
  shortenLinks: boolean;
  postIds: any[];
  errors: string[];
  rawData: any;
  createdAt: string;
  updatedAt: string;
}

function Calendar() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'calendar' | 'timeline'>('calendar');

  // Fetch post history
  const { data: postHistory, isLoading, error } = useQuery({
    queryKey: ['/api/post-history', statusFilter],
    retry: false,
  });

  // Auto-sync post history on component mount and periodically
  useEffect(() => {
    const autoSync = async () => {
      try {
        console.log('Auto-syncing post history on Calendar page load...');
        const result = await apiRequest('POST', '/api/post-history/sync');
        console.log('Auto-sync result:', result);
        queryClient.invalidateQueries({ queryKey: ['/api/post-history'] });
      } catch (error) {
        console.log('Auto-sync failed, will rely on manual sync:', error);
      }
    };

    // Auto-sync on page load
    autoSync();

    // Set up periodic sync every 30 seconds while on the calendar page
    const interval = setInterval(autoSync, 30000);

    return () => clearInterval(interval);
  }, [queryClient]);

  // Sync post history mutation
  const syncMutation = useMutation({
    mutationFn: () => apiRequest('POST', '/api/post-history/sync'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/post-history'] });
      toast({
        title: "Sync Complete",
        description: "Post history has been synced successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Sync Failed",
        description: error.message || "Failed to sync post history",
        variant: "destructive",
      });
    },
  });

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'success':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      case 'error':
      case 'failed':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'success':
        return <CheckCircle className="h-4 w-4" />;
      case 'error':
      case 'failed':
        return <XCircle className="h-4 w-4" />;
      case 'pending':
        return <AlertCircle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getPlatformColor = (platform: string) => {
    const colors: { [key: string]: string } = {
      facebook: 'bg-blue-500',
      instagram: 'bg-pink-500',
      twitter: 'bg-sky-500',
      linkedin: 'bg-blue-700',
      tiktok: 'bg-black',
      youtube: 'bg-red-500',
      reddit: 'bg-orange-500',
      pinterest: 'bg-red-600',
    };
    return colors[platform.toLowerCase()] || 'bg-gray-500';
  };

  const filteredPosts = (postHistory as PostHistory[] || []).filter((post: PostHistory) => {
    const statusMatch = statusFilter === 'all' || post.status === statusFilter;
    const platformMatch = platformFilter === 'all' || 
      post.platforms.some((p: string) => p.toLowerCase().includes(platformFilter.toLowerCase()));
    return statusMatch && platformMatch;
  });

  const groupedPosts = filteredPosts.reduce((groups: { [key: string]: PostHistory[] }, post: PostHistory) => {
    const date = new Date(post.created).toDateString();
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(post);
    return groups;
  }, {});

  // Convert post history to calendar events
  const calendarData = filteredPosts.map((post: PostHistory) => ({
    day: new Date(post.created),
    events: [{
      id: post.id,
      name: post.post.length > 50 ? post.post.substring(0, 50) + '...' : post.post,
      time: format(new Date(post.created), 'h:mm a'),
      datetime: post.created,
      platforms: post.platforms,
      status: post.status as 'success' | 'error' | 'pending',
      postUrl: post.postIds?.[0]?.postUrl
    }]
  }));

  // Group calendar events by day
  const groupedCalendarData = calendarData.reduce((groups: { [key: string]: any }, item: any) => {
    const dateKey = format(item.day, 'yyyy-MM-dd');
    if (!groups[dateKey]) {
      groups[dateKey] = {
        day: item.day,
        events: []
      };
    }
    groups[dateKey].events.push(...item.events);
    return groups;
  }, {});

  const finalCalendarData = Object.values(groupedCalendarData);

  if (error) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <XCircle className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">
                Failed to load post history
              </h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {error.message}
              </p>
              <div className="mt-6">
                <Button onClick={() => window.location.reload()}>
                  Try again
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Content Calendar</h1>
          <p className="text-muted-foreground">
            View and manage your published posts across all platforms
          </p>
        </div>
        <div className="flex items-center gap-4">
          {/* View Toggle */}
          <div className="flex items-center gap-2 bg-muted p-1 rounded-lg">
            <Button
              variant={viewMode === 'calendar' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('calendar')}
              className="flex items-center gap-2"
            >
              <Grid3X3 className="h-4 w-4" />
              Calendar
            </Button>
            <Button
              variant={viewMode === 'timeline' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('timeline')}
              className="flex items-center gap-2"
            >
              <List className="h-4 w-4" />
              Timeline
            </Button>
          </div>
          
          <Button 
            onClick={() => syncMutation.mutate()}
            disabled={syncMutation.isPending}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
            {syncMutation.isPending ? 'Refreshing...' : 'Refresh Posts'}
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-4 mb-6">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="success">Success</SelectItem>
            <SelectItem value="error">Error</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
          </SelectContent>
        </Select>

        <Select value={platformFilter} onValueChange={setPlatformFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Filter by platform" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Platforms</SelectItem>
            <SelectItem value="facebook">Facebook</SelectItem>
            <SelectItem value="instagram">Instagram</SelectItem>
            <SelectItem value="twitter">Twitter</SelectItem>
            <SelectItem value="linkedin">LinkedIn</SelectItem>
            <SelectItem value="tiktok">TikTok</SelectItem>
            <SelectItem value="youtube">YouTube</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Posts</p>
                <p className="text-2xl font-bold">{filteredPosts.length}</p>
              </div>
              <CalendarDays className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Successful</p>
                <p className="text-2xl font-bold text-green-600">
                  {filteredPosts.filter((p: PostHistory) => p.status === 'success').length}
                </p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Failed</p>
                <p className="text-2xl font-bold text-red-600">
                  {filteredPosts.filter((p: PostHistory) => p.status === 'error' || p.status === 'failed').length}
                </p>
              </div>
              <XCircle className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Platforms</p>
                <p className="text-2xl font-bold">
                  {Array.from(new Set(filteredPosts.flatMap((p: PostHistory) => p.platforms))).length}
                </p>
              </div>
              <Share2 className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Calendar/Timeline Content */}
      {viewMode === 'calendar' ? (
        isLoading ? (
          <div className="flex items-center justify-center h-96">
            <div className="text-center">
              <RefreshCw className="mx-auto h-8 w-8 animate-spin text-muted-foreground" />
              <p className="mt-2 text-muted-foreground">Loading calendar...</p>
            </div>
          </div>
        ) : (
          <div className="bg-background border rounded-lg overflow-hidden">
            <FullScreenCalendar data={finalCalendarData as any} />
          </div>
        )
      ) : (
        /* Timeline View */
        isLoading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <Skeleton className="h-4 w-full mb-2" />
                  <Skeleton className="h-4 w-3/4 mb-4" />
                  <div className="flex gap-2 mb-2">
                    <Skeleton className="h-6 w-16" />
                    <Skeleton className="h-6 w-16" />
                  </div>
                  <Skeleton className="h-4 w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(groupedPosts)
              .sort(([a], [b]) => new Date(b).getTime() - new Date(a).getTime())
              .map(([date, posts]) => (
                <div key={date}>
                  <h2 className="text-lg font-semibold mb-3 text-muted-foreground">
                    {new Date(date).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </h2>
                  <div className="space-y-3">
                    {posts.map((post: PostHistory) => (
                      <Card key={post.id}>
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center gap-2">
                              {getStatusIcon(post.status)}
                              <Badge className={getStatusColor(post.status)}>
                                {post.status}
                              </Badge>
                              <span className="text-sm text-muted-foreground">
                                {formatDate(post.created)}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              {post.platforms.map((platform: string, index: number) => (
                                <Badge 
                                  key={index} 
                                  variant="secondary"
                                  className={`text-white ${getPlatformColor(platform)}`}
                                >
                                  {platform}
                                </Badge>
                              ))}
                            </div>
                          </div>

                          <div className="mb-4">
                            <p className="text-sm leading-relaxed line-clamp-3">
                              {post.post}
                            </p>
                          </div>

                          {post.mediaUrls && post.mediaUrls.length > 0 && (
                            <div className="mb-4">
                              <p className="text-xs text-muted-foreground mb-2">
                                {post.mediaUrls.length} media file(s) attached
                              </p>
                              <div className="flex gap-2 flex-wrap">
                                {post.mediaUrls.slice(0, 3).map((url: string, index: number) => (
                                  <div key={index} className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-md flex items-center justify-center">
                                    <img 
                                      src={url} 
                                      alt={`Media ${index + 1}`}
                                      className="w-full h-full object-cover rounded-md"
                                      onError={(e) => {
                                        (e.target as HTMLImageElement).style.display = 'none';
                                      }}
                                    />
                                  </div>
                                ))}
                                {post.mediaUrls.length > 3 && (
                                  <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-md flex items-center justify-center text-xs text-muted-foreground">
                                    +{post.mediaUrls.length - 3}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {post.errors && post.errors.length > 0 && (
                            <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
                              <p className="text-sm font-medium text-red-800 dark:text-red-400 mb-1">
                                Errors:
                              </p>
                              <ul className="text-sm text-red-700 dark:text-red-300 list-disc list-inside">
                                {post.errors.map((error: string, index: number) => (
                                  <li key={index}>{error}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>ID: {post.ayrshareId}</span>
                            {post.type && (
                              <Badge variant="outline" className="text-xs">
                                {post.type}
                              </Badge>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        )
      )}

      {!isLoading && filteredPosts.length === 0 && (
        <Card>
          <CardContent className="p-12">
            <div className="text-center">
              <CalendarDays className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">
                No posts found
              </h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {statusFilter !== 'all' || platformFilter !== 'all' 
                  ? 'Try adjusting your filters or sync your post history.'
                  : 'Sync your post history to see your published content here.'
                }
              </p>
              <div className="mt-6">
                <Button 
                  onClick={() => syncMutation.mutate()}
                  disabled={syncMutation.isPending}
                  className="flex items-center gap-2"
                >
                  <RefreshCw className={`h-4 w-4 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
                  Sync Post History
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default Calendar;