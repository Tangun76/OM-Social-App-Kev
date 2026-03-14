import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Reply, 
  Trash2, 
  Flag, 
  Heart, 
  MoreHorizontal,
  MessageCircle,
  Image,
  Smile
} from "lucide-react";
import { useState } from "react";
import { apiRequest } from "@/lib/queryClient";

interface Comment {
  id: number;
  postId: number;
  platform: string;
  commentId: string;
  authorName: string;
  content: string;
  isRead: boolean;
  hasReplied: boolean;
  likes: number;
  createdAt: string;
}

export default function CommentsPage() {
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [replyText, setReplyText] = useState("");
  const queryClient = useQueryClient();

  const { data: comments, isLoading } = useQuery<Comment[]>({
    queryKey: ["/api/comments"],
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (commentId: number) => {
      return apiRequest("PATCH", `/api/comments/${commentId}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/comments"] });
    },
  });

  const replyMutation = useMutation({
    mutationFn: async (data: { commentId: number; reply: string }) => {
      return apiRequest("PATCH", `/api/comments/${data.commentId}/reply`, {
        reply: data.reply,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/comments"] });
      setReplyingTo(null);
      setReplyText("");
    },
  });

  const handleReply = (commentId: number) => {
    if (!replyText.trim()) return;
    replyMutation.mutate({ commentId, reply: replyText });
  };

  const getPlatformIcon = (platform: string) => {
    const icons = {
      facebook: "🔵",
      instagram: "🟣", 
      twitter: "🔷",
      linkedin: "🔹",
    };
    return icons[platform as keyof typeof icons] || "💬";
  };

  const getPlatformColor = (platform: string) => {
    const colors = {
      facebook: "bg-blue-500",
      instagram: "bg-pink-500",
      twitter: "bg-blue-400",
      linkedin: "bg-blue-700",
    };
    return colors[platform as keyof typeof colors] || "bg-gray-500";
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-48 bg-gray-200 rounded-xl"></div>
          ))}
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
            <h1 className="text-2xl font-semibold text-foreground">Social Comments</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Manage comments and engage with your audience
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <Select defaultValue="all-platforms">
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all-platforms">All Platforms</SelectItem>
                <SelectItem value="facebook">Facebook</SelectItem>
                <SelectItem value="instagram">Instagram</SelectItem>
                <SelectItem value="twitter">Twitter</SelectItem>
              </SelectContent>
            </Select>
            <Select defaultValue="all-comments">
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all-comments">All Comments</SelectItem>
                <SelectItem value="unread">Unread</SelectItem>
                <SelectItem value="replied">Replied</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </header>

      <div className="p-6 space-y-6">
        {/* Comments List */}
        {comments && comments.length > 0 ? (
          comments.map((comment) => (
            <Card key={comment.id}>
              <CardContent className="p-6">
                <div className="flex items-start space-x-4">
                  <div className={`w-12 h-12 ${getPlatformColor(comment.platform)} rounded-full flex items-center justify-center`}>
                    <span className="text-white">
                      {getPlatformIcon(comment.platform)}
                    </span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <p className="text-sm font-medium text-foreground">
                          {comment.authorName}
                        </p>
                        <span className="text-xs text-muted-foreground">
                          on {comment.platform}
                        </span>
                        <span className="text-xs text-muted-foreground">•</span>
                        <span className="text-xs text-muted-foreground">
                          {new Date(comment.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        {!comment.isRead && (
                          <Badge variant="destructive" className="text-xs">
                            Unread
                          </Badge>
                        )}
                        {comment.hasReplied && (
                          <Badge variant="secondary" className="text-xs">
                            Replied
                          </Badge>
                        )}
                        <Button variant="ghost" size="sm">
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="mt-3 p-3 bg-muted rounded-lg">
                      <p className="text-sm text-muted-foreground mb-2">
                        Original Post: "Check out our latest social media management features! 🚀"
                      </p>
                    </div>

                    <div className="mt-3">
                      <p className="text-sm text-foreground">{comment.content}</p>
                    </div>

                    <div className="flex items-center justify-between mt-4">
                      <div className="flex items-center space-x-4">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setReplyingTo(replyingTo === comment.id ? null : comment.id);
                            setReplyText("");
                          }}
                        >
                          <Reply className="w-4 h-4 mr-1" />
                          Reply
                        </Button>
                        <Button variant="ghost" size="sm">
                          <Trash2 className="w-4 h-4 mr-1" />
                          Delete
                        </Button>
                        <Button variant="ghost" size="sm">
                          <Flag className="w-4 h-4 mr-1" />
                          Flag
                        </Button>
                        {!comment.isRead && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => markAsReadMutation.mutate(comment.id)}
                          >
                            Mark as Read
                          </Button>
                        )}
                      </div>
                      <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                        <Heart className="w-4 h-4" />
                        <span>{comment.likes} likes</span>
                      </div>
                    </div>

                    {/* Reply Box */}
                    {replyingTo === comment.id && (
                      <div className="mt-4 p-4 bg-muted rounded-lg">
                        <div className="flex items-start space-x-3">
                          <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                            <span className="text-xs font-medium text-primary-foreground">
                              JS
                            </span>
                          </div>
                          <div className="flex-1">
                            <Textarea
                              placeholder="Write your reply..."
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              className="resize-none"
                              rows={3}
                            />
                            <div className="flex items-center justify-between mt-3">
                              <div className="flex items-center space-x-2">
                                <Button variant="ghost" size="sm">
                                  <Image className="w-4 h-4" />
                                </Button>
                                <Button variant="ghost" size="sm">
                                  <Smile className="w-4 h-4" />
                                </Button>
                              </div>
                              <div className="flex items-center space-x-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setReplyingTo(null);
                                    setReplyText("");
                                  }}
                                >
                                  Cancel
                                </Button>
                                <Button
                                  onClick={() => handleReply(comment.id)}
                                  disabled={!replyText.trim() || replyMutation.isPending}
                                >
                                  Send Reply
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Previous Reply (if exists) */}
                    {comment.hasReplied && (
                      <div className="mt-4 p-3 bg-primary/10 border-l-4 border-primary">
                        <div className="flex items-center space-x-2 mb-2">
                          <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                            <span className="text-xs font-medium text-primary-foreground">
                              JS
                            </span>
                          </div>
                          <span className="text-sm font-medium text-foreground">You replied:</span>
                          <span className="text-xs text-muted-foreground">
                            {new Date(comment.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-sm text-foreground">
                          Thank you for your comment! We really appreciate your feedback and support. 
                          Stay tuned for more exciting updates! 🎉
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <MessageCircle className="w-8 h-8 text-primary" />
            </div>
            <p className="text-lg font-medium text-foreground mb-2">No comments yet</p>
            <p className="text-sm text-muted-foreground">
              Comments on your posts will appear here for you to manage and respond to
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
