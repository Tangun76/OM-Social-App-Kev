import { useState, useRef } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { 
  Save, 
  Send, 
  Upload, 
  Hash, 
  Link,
  Calendar,
  User,
  Heart,
  MessageCircle,
  Share,
  Sparkles,
  TrendingUp,
  Clock,
  Lightbulb,
  CheckCircle2,
  X,
  Image,
  Video,
  Plus,
  Play
} from "lucide-react";
import { SUPPORTED_PLATFORMS, getPlatformInfo } from "@/lib/ayrshare";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { SocialAccount } from "@shared/schema";

interface PostFormData {
  content: string;
  platforms: string[];
  mediaUrls: string[];
  scheduledAt: string | null;
  status: "draft" | "scheduled" | "published";
}

interface UploadedFile {
  file: File;
  url: string;
  type: 'image' | 'video';
  preview: string;
}

export default function UploadPage() {
  const [formData, setFormData] = useState<PostFormData>({
    content: "",
    platforms: [],
    mediaUrls: [],
    scheduledAt: null,
    status: "published",
  });
  const [scheduleType, setScheduleType] = useState<"now" | "later">("now");
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTime, setScheduledTime] = useState("");
  const [autoHashtags, setAutoHashtags] = useState(true);
  const [shortenLinks, setShortenLinks] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const queryClient = useQueryClient();
  const { toast } = useToast();



  // Fetch connected social accounts
  const { data: connectedAccounts = [], isLoading: isLoadingAccounts } = useQuery<SocialAccount[]>({
    queryKey: ["/api/social-accounts"],
  });

  const createPostMutation = useMutation({
    mutationFn: async (data: PostFormData & { files: File[] }) => {
      const formData = new FormData();
      
      // Add text data
      formData.append('content', data.content);
      formData.append('platforms', JSON.stringify(data.platforms));
      formData.append('scheduledAt', data.scheduledAt || '');
      formData.append('status', data.status);
      
      // Add files
      data.files.forEach((file) => {
        formData.append('files', file);
      });
      
      const response = await fetch("/api/posts", {
        method: "POST",
        body: formData,
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create post');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/metrics"] });
      toast({
        title: "Post created successfully!",
        description: formData.status === "published" 
          ? "Your post has been published to selected platforms."
          : "Your post has been saved as draft.",
      });
      // Reset form
      setFormData({
        content: "",
        platforms: [],
        mediaUrls: [],
        scheduledAt: null,
        status: "published",
      });
      setScheduledDate("");
      setScheduledTime("");
    },
    onError: (error: any) => {
      toast({
        title: "Failed to create post",
        description: error.message || "Please try again later.",
        variant: "destructive",
      });
    },
  });

  const handlePlatformToggle = (platformId: string) => {
    setFormData(prev => ({
      ...prev,
      platforms: prev.platforms.includes(platformId)
        ? prev.platforms.filter(p => p !== platformId)
        : [...prev.platforms, platformId]
    }));
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    setIsUploading(true);
    const newFiles: UploadedFile[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      
      // Check file type
      const isImage = file.type.startsWith('image/');
      const isVideo = file.type.startsWith('video/');
      
      if (!isImage && !isVideo) {
        toast({
          title: "Invalid file type",
          description: `${file.name} is not a supported media file.`,
          variant: "destructive",
        });
        continue;
      }

      // Check file size (100MB limit)
      if (file.size > 100 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: `${file.name} exceeds the 100MB limit.`,
          variant: "destructive",
        });
        continue;
      }

      try {
        // Create preview URL
        const preview = URL.createObjectURL(file);
        
        // For videos, we'll also create a thumbnail
        let thumbnail = preview;
        if (isVideo) {
          // Create a video element to extract thumbnail
          const video = document.createElement('video');
          video.src = preview;
          video.currentTime = 1; // Get frame at 1 second
          
          // We'll use the video preview directly - browsers handle video thumbnails
          thumbnail = preview;
        }
        
        // Store the actual file for multipart upload
        const publicUrl = preview; // Keep blob URL for preview
        
        newFiles.push({
          file,
          url: publicUrl,
          type: isImage ? 'image' : 'video',
          preview: isImage ? preview : thumbnail
        });

        toast({
          title: "File uploaded",
          description: `${file.name} added to your post.`,
        });
      } catch (error) {
        toast({
          title: "Upload failed",
          description: `Failed to upload ${file.name}.`,
          variant: "destructive",
        });
      }
    }

    setUploadedFiles(prev => [...prev, ...newFiles]);
    setFormData(prev => ({
      ...prev,
      mediaUrls: [...prev.mediaUrls, ...newFiles.map(f => f.url)]
    }));
    setIsUploading(false);
  };

  const removeFile = (index: number) => {
    const fileToRemove = uploadedFiles[index];
    URL.revokeObjectURL(fileToRemove.preview);
    
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
    setFormData(prev => ({
      ...prev,
      mediaUrls: prev.mediaUrls.filter((_, i) => i !== index)
    }));
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    handleFileUpload(files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleSubmit = (status: "draft" | "published") => {
    let scheduledAt = null;
    let finalStatus = status;

    if (scheduleType === "later" && scheduledDate && scheduledTime) {
      scheduledAt = new Date(`${scheduledDate}T${scheduledTime}`).toISOString();
      finalStatus = "scheduled";
    }

    const postData = {
      ...formData,
      scheduledAt,
      status: finalStatus,
      files: uploadedFiles.map(f => f.file), // Send the actual File objects
    };

    createPostMutation.mutate(postData);
  };

  const charactersRemaining = 280 - formData.content.length;

  return (
    <div className="h-full overflow-y-auto">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">Upload Posts</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Create and publish content across 13 social platforms
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <Button 
              variant="outline" 
              onClick={() => handleSubmit("draft")}
              disabled={createPostMutation.isPending}
            >
              <Save className="w-4 h-4 mr-2" />
              Save Draft
            </Button>
            <Button 
              onClick={() => handleSubmit("published")}
              disabled={createPostMutation.isPending || formData.platforms.length === 0}
            >
              <Send className="w-4 h-4 mr-2" />
              {scheduleType === "later" ? "Schedule Post" : "Publish Now"}
            </Button>
          </div>
        </div>
      </header>

      <div className="p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Platform Selection */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Select Connected Platforms</span>
                <Badge variant="secondary">{connectedAccounts.length} connected</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingAccounts ? (
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="flex flex-col items-center p-4 border-2 rounded-lg animate-pulse">
                      <div className="w-8 h-8 bg-muted rounded-full mb-2"></div>
                      <div className="w-16 h-4 bg-muted rounded mb-2"></div>
                      <div className="w-full h-2 bg-muted rounded"></div>
                    </div>
                  ))}
                </div>
              ) : connectedAccounts.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-4">No social accounts connected yet.</p>
                  <Button variant="outline" onClick={() => window.location.href = '/connect-socials'}>
                    Connect Social Accounts
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {connectedAccounts
                    .filter(account => account.isConnected)
                    .map((account) => {
                      const platformInfo = getPlatformInfo(account.platform);
                      return (
                        <label 
                          key={account.id}
                          className={`flex flex-col items-center p-4 border-2 rounded-lg cursor-pointer transition-all ${
                            formData.platforms.includes(account.platform)
                              ? "border-primary bg-primary/5 shadow-sm"
                              : "border-border hover:border-primary/50 hover:shadow-sm"
                          }`}
                        >
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={formData.platforms.includes(account.platform)}
                            onChange={() => handlePlatformToggle(account.platform)}
                          />
                          <div className="relative">
                            <i className={`${platformInfo.icon} text-2xl ${platformInfo.color} mb-2`}></i>
                            {formData.platforms.includes(account.platform) && (
                              <CheckCircle2 className="absolute -top-1 -right-1 w-4 h-4 text-primary bg-white rounded-full" />
                            )}
                          </div>
                          <span className="text-sm font-medium text-foreground text-center">{platformInfo.name}</span>
                          <span className="text-xs text-muted-foreground text-center truncate w-full">
                            {account.displayName || account.accountName}
                          </span>
                          <div className={`w-full h-2 rounded-full mt-2 transition-colors ${
                            formData.platforms.includes(account.platform) ? "bg-primary" : "bg-border"
                          }`}></div>
                        </label>
                      );
                    })}
                </div>
              )}
              
              {connectedAccounts.length > 0 && (
                <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm text-blue-800">
                    <strong>Tip:</strong> Select multiple platforms to post to all at once. Your content will be optimized for each platform automatically.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Content Creation */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Post Content */}
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Create Your Post</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="content">Post Content</Label>
                    <Textarea
                      id="content"
                      placeholder="What's on your mind? Share your thoughts with your audience..."
                      value={formData.content}
                      onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                      className="resize-none"
                      rows={6}
                    />
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center space-x-4">
                        <Button variant="ghost" size="sm">
                          <Hash className="w-4 h-4 mr-1" />
                          Auto Hashtags
                        </Button>
                        <Button variant="ghost" size="sm">
                          <Link className="w-4 h-4 mr-1" />
                          Shorten URLs
                        </Button>
                      </div>
                      <span className={`text-sm ${
                        charactersRemaining < 0 ? "text-destructive" : "text-muted-foreground"
                      }`}>
                        {charactersRemaining} characters remaining
                      </span>
                    </div>
                  </div>

                  {/* Media Upload */}
                  <div>
                    <Label className="flex items-center justify-between">
                      <span>Media</span>
                      {uploadedFiles.length > 0 && (
                        <Badge variant="secondary">{uploadedFiles.length} file{uploadedFiles.length !== 1 ? 's' : ''}</Badge>
                      )}
                    </Label>
                    
                    {/* File Upload Area */}
                    <div 
                      className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary/50 transition-colors cursor-pointer"
                      onDrop={handleDrop}
                      onDragOver={handleDragOver}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <div className="space-y-2">
                        {isUploading ? (
                          <>
                            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
                            <p className="text-sm text-muted-foreground">Uploading files...</p>
                          </>
                        ) : (
                          <>
                            <Upload className="w-12 h-12 text-muted-foreground mx-auto" />
                            <div>
                              <p className="text-sm text-muted-foreground">
                                Drag and drop your files here, or{" "}
                                <span className="text-primary hover:text-primary/80 font-medium">
                                  browse files
                                </span>
                              </p>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              Supports: JPG, PNG, GIF, MP4, MOV (Max 100MB)
                            </p>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Hidden File Input */}
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept="image/*,video/*"
                      className="hidden"
                      onChange={(e) => handleFileUpload(e.target.files)}
                    />

                    {/* File Previews */}
                    {uploadedFiles.length > 0 && (
                      <div className="mt-4 space-y-3">
                        <div className="text-sm font-medium text-foreground">Uploaded Files:</div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {uploadedFiles.map((file, index) => (
                            <div key={index} className="relative group">
                              <div className="bg-muted rounded-lg overflow-hidden max-h-80">
                                {file.type === 'image' ? (
                                  <img
                                    src={file.preview}
                                    alt={file.file.name}
                                    className="w-full h-auto object-contain"
                                  />
                                ) : (
                                  <div className="relative w-full">
                                    <video
                                      src={file.preview}
                                      className="w-full h-auto object-contain max-h-80"
                                      controls
                                      playsInline
                                      preload="metadata"
                                      onClick={(e) => {
                                        const video = e.target as HTMLVideoElement;
                                        if (video.paused) {
                                          video.play();
                                        } else {
                                          video.pause();
                                        }
                                      }}
                                    />
                                  </div>
                                )}
                              </div>
                              
                              {/* File Info */}
                              <div className="mt-2 px-2 py-2 bg-background/80 rounded-b-lg">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-2">
                                    {file.type === 'image' ? (
                                      <Image className="w-4 h-4 text-muted-foreground" />
                                    ) : (
                                      <Video className="w-4 h-4 text-muted-foreground" />
                                    )}
                                    <div>
                                      <div className="text-sm font-medium text-foreground truncate max-w-40">
                                        {file.file.name}
                                      </div>
                                      <div className="text-xs text-muted-foreground">
                                        {(file.file.size / 1024 / 1024).toFixed(1)} MB
                                      </div>
                                    </div>
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0 opacity-70 hover:opacity-100 transition-opacity hover:bg-destructive/10"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      removeFile(index);
                                    }}
                                  >
                                    <X className="w-4 h-4 text-destructive" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* AI Content Generation */}
                  <Card className="border-secondary/20 bg-secondary/5">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-secondary rounded-full flex items-center justify-center">
                            <Sparkles className="w-4 h-4 text-secondary-foreground" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-foreground">AI Content Assistant</p>
                            <p className="text-xs text-muted-foreground">Generate engaging content with AI</p>
                          </div>
                        </div>
                        <Button variant="secondary">
                          Generate
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </CardContent>
              </Card>

              {/* Scheduling */}
              <Card>
                <CardHeader>
                  <CardTitle>Schedule Options</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <RadioGroup 
                    value={scheduleType} 
                    onValueChange={(value: "now" | "later") => setScheduleType(value)}
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="now" id="now" />
                      <Label htmlFor="now">Publish Now</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="later" id="later" />
                      <Label htmlFor="later">Schedule for Later</Label>
                    </div>
                  </RadioGroup>

                  {scheduleType === "later" && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="date">Date</Label>
                        <Input
                          id="date"
                          type="date"
                          value={scheduledDate}
                          onChange={(e) => setScheduledDate(e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="time">Time</Label>
                        <Input
                          id="time"
                          type="time"
                          value={scheduledTime}
                          onChange={(e) => setScheduledTime(e.target.value)}
                        />
                      </div>
                    </div>
                  )}

                  <Card className="border-blue-200 bg-blue-50">
                    <CardContent className="p-3">
                      <div className="flex items-center space-x-2">
                        <Lightbulb className="w-4 h-4 text-blue-600" />
                        <p className="text-sm text-blue-800">
                          <strong>Tip:</strong> Best posting times for your audience are 9 AM, 1 PM, and 7 PM based on your analytics.
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </CardContent>
              </Card>
            </div>

            {/* Preview & Settings */}
            <div className="space-y-6">
              {/* Preview */}
              <Card>
                <CardHeader>
                  <CardTitle>Preview</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                        <User className="w-4 h-4 text-primary-foreground" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">John Smith</p>
                        <p className="text-xs text-muted-foreground">@johnsmith • Now</p>
                      </div>
                    </div>

                    <div className="bg-muted/50 rounded-lg p-4 min-h-[100px]">
                      {formData.content ? (
                        <p className="text-sm text-foreground whitespace-pre-wrap">
                          {formData.content}
                        </p>
                      ) : (
                        <p className="text-sm text-muted-foreground italic">
                          Preview of your post content will appear here as you type...
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-border">
                      <div className="flex items-center space-x-4 text-muted-foreground">
                        <button className="flex items-center space-x-1 hover:text-red-500 transition-colors">
                          <Heart className="w-4 h-4" />
                          <span className="text-xs">0</span>
                        </button>
                        <button className="flex items-center space-x-1 hover:text-blue-500 transition-colors">
                          <MessageCircle className="w-4 h-4" />
                          <span className="text-xs">0</span>
                        </button>
                        <button className="flex items-center space-x-1 hover:text-green-500 transition-colors">
                          <Share className="w-4 h-4" />
                          <span className="text-xs">0</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Advanced Settings */}
              <Card>
                <CardHeader>
                  <CardTitle>Advanced Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-foreground">Auto-generate hashtags</p>
                      <p className="text-xs text-muted-foreground">Add relevant hashtags automatically</p>
                    </div>
                    <Switch checked={autoHashtags} onCheckedChange={setAutoHashtags} />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-foreground">Link shortening</p>
                      <p className="text-xs text-muted-foreground">Automatically shorten URLs in posts</p>
                    </div>
                    <Switch checked={shortenLinks} onCheckedChange={setShortenLinks} />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-foreground">Cross-post notifications</p>
                      <p className="text-xs text-muted-foreground">Get notified when posts are published</p>
                    </div>
                    <Switch checked={notifications} onCheckedChange={setNotifications} />
                  </div>
                </CardContent>
              </Card>

              {/* Post Analytics Prediction */}
              <Card className="bg-gradient-to-r from-accent/10 to-success/10 border-accent/20">
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold mb-4 flex items-center">
                    <TrendingUp className="w-5 h-5 mr-2" />
                    Predicted Performance
                  </h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-foreground">Expected Reach</span>
                      <span className="text-sm font-semibold text-foreground">2.4K - 3.1K</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-foreground">Engagement Rate</span>
                      <span className="text-sm font-semibold text-foreground">4.2% - 6.8%</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-foreground">Best Platform</span>
                      <Badge variant="secondary" className="text-sm font-semibold">
                        {formData.platforms.length > 0 ? formData.platforms[0] : "Select platforms"}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
