import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { 
  Search, 
  Send, 
  Paperclip, 
  Smile, 
  MoreVertical,
  Plus 
} from "lucide-react";
import { useState } from "react";
import { apiRequest } from "@/lib/queryClient";

interface Message {
  id: number;
  platform: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  content: string;
  isRead: boolean;
  isFromUser: boolean;
  createdAt: string;
}

type ConversationMap = Record<string, Message[]>;

export default function MessagesPage() {
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const queryClient = useQueryClient();

  const { data: conversations, isLoading } = useQuery<ConversationMap>({
    queryKey: ["/api/messages"],
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (data: { conversationId: string; content: string; platform: string }) => {
      return apiRequest("POST", "/api/messages", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/messages"] });
      setReplyText("");
    },
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (messageId: number) => {
      return apiRequest("PATCH", `/api/messages/${messageId}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/messages"] });
    },
  });

  const conversationList = conversations ? Object.entries(conversations) : [];
  const selectedMessages = selectedConversation ? conversations?.[selectedConversation] || [] : [];
  const selectedConversationData = selectedMessages[0];

  const handleSendMessage = () => {
    if (!replyText.trim() || !selectedConversation || !selectedConversationData) return;

    sendMessageMutation.mutate({
      conversationId: selectedConversation,
      content: replyText,
      platform: selectedConversationData.platform,
    });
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
        <div className="animate-pulse flex space-x-6">
          <div className="w-1/3 h-96 bg-gray-200 rounded-xl"></div>
          <div className="flex-1 h-96 bg-gray-200 rounded-xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-hidden">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">Social Messages</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Unified messaging across Facebook, Instagram, and X
            </p>
          </div>
          <Button variant="default">
            <Plus className="w-4 h-4 mr-2" />
            New Message
          </Button>
        </div>
      </header>

      <div className="flex h-full">
        {/* Message List */}
        <div className="w-1/3 border-r border-border bg-white">
          <div className="p-4 border-b border-border">
            <div className="relative">
              <Input
                placeholder="Search conversations..."
                className="pl-10"
              />
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
            </div>
          </div>

          <div className="overflow-y-auto">
            {conversationList.length > 0 ? (
              conversationList.map(([conversationId, messages]) => {
                const latestMessage = messages[messages.length - 1];
                const unreadCount = messages.filter(m => !m.isRead && !m.isFromUser).length;

                return (
                  <div
                    key={conversationId}
                    className={`p-4 border-b border-border hover:bg-muted cursor-pointer transition-colors ${
                      selectedConversation === conversationId ? "bg-muted" : ""
                    }`}
                    onClick={() => {
                      setSelectedConversation(conversationId);
                      // Mark unread messages as read
                      messages.forEach(msg => {
                        if (!msg.isRead && !msg.isFromUser) {
                          markAsReadMutation.mutate(msg.id);
                        }
                      });
                    }}
                  >
                    <div className="flex items-start space-x-3">
                      <div className={`w-10 h-10 ${getPlatformColor(latestMessage.platform)} rounded-full flex items-center justify-center`}>
                        <span className="text-white text-sm">
                          {getPlatformIcon(latestMessage.platform)}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium text-foreground truncate">
                            {latestMessage.senderName}
                          </p>
                          <span className="text-xs text-muted-foreground">
                            {new Date(latestMessage.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground truncate mt-1">
                          {latestMessage.content}
                        </p>
                        <div className="flex items-center justify-between mt-2">
                          <Badge variant="outline" className="text-xs">
                            {latestMessage.platform}
                          </Badge>
                          {unreadCount > 0 && (
                            <Badge variant="destructive" className="text-xs">
                              {unreadCount} unread
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-8 text-center">
                <p className="text-sm text-muted-foreground">No conversations yet</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Messages will appear here when users contact you
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Message Content */}
        <div className="flex-1 flex flex-col bg-muted/30">
          {selectedConversation ? (
            <>
              {/* Conversation Header */}
              <div className="p-4 bg-white border-b border-border">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`w-10 h-10 ${getPlatformColor(selectedConversationData.platform)} rounded-full flex items-center justify-center`}>
                      <span className="text-white text-sm">
                        {getPlatformIcon(selectedConversationData.platform)}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {selectedConversationData.senderName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {selectedConversationData.platform} • Active recently
                      </p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm">
                    <MoreVertical className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {selectedMessages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.isFromUser ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                        message.isFromUser
                          ? "bg-primary text-primary-foreground"
                          : "bg-white shadow"
                      }`}
                    >
                      <p className="text-sm">{message.content}</p>
                      <p className={`text-xs mt-1 ${
                        message.isFromUser 
                          ? "text-primary-foreground/75" 
                          : "text-muted-foreground"
                      }`}>
                        {new Date(message.createdAt).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Message Input */}
              <div className="p-4 bg-white border-t border-border">
                <div className="flex items-end space-x-4">
                  <Button variant="ghost" size="sm">
                    <Paperclip className="w-4 h-4" />
                  </Button>
                  <div className="flex-1">
                    <Textarea
                      placeholder="Type your message..."
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      className="resize-none"
                      rows={2}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage();
                        }
                      }}
                    />
                  </div>
                  <Button variant="ghost" size="sm">
                    <Smile className="w-4 h-4" />
                  </Button>
                  <Button 
                    onClick={handleSendMessage}
                    disabled={!replyText.trim() || sendMessageMutation.isPending}
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Send className="w-8 h-8 text-primary" />
                </div>
                <p className="text-lg font-medium text-foreground mb-2">Select a conversation</p>
                <p className="text-sm text-muted-foreground">
                  Choose a conversation from the list to start messaging
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
