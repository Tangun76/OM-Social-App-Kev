import { pgTable, text, serial, integer, boolean, timestamp, jsonb, varchar, index, doublePrecision, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().notNull(), // Replit user ID
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  ayrshareProfileKey: varchar("ayrshare_profile_key"), // Store Ayrshare profile key for API calls
  ayrshareRefId: varchar("ayrshare_ref_id"), // Store Ayrshare refId for profile association
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// User profile data from Ayrshare /api/user endpoint
export const userProfiles = pgTable("user_profiles", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id).unique(),
  activeSocialAccounts: jsonb("active_social_accounts").$type<string[]>(), // Array of platform names
  email: varchar("email"),
  lastApiCall: timestamp("last_api_call"),
  messagingEnabled: boolean("messaging_enabled"),
  monthlyApiCalls: integer("monthly_api_calls"),
  monthlyPostCount: integer("monthly_post_count"),
  monthlyPostQuota: integer("monthly_post_quota"),
  refId: varchar("ref_id"), // Ayrshare refId
  title: varchar("title"),
  lastUpdated: timestamp("last_updated"),
  nextUpdate: timestamp("next_update"),
  rawData: jsonb("raw_data"), // Store full response for future extensibility
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const socialAccounts = pgTable("social_accounts", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id),
  platform: text("platform").notNull(), // facebook, instagram, twitter, linkedin, etc.
  accountId: text("account_id").notNull(),
  accountName: text("account_name").notNull(),
  displayName: text("display_name"),
  username: text("username"),
  profileUrl: text("profile_url"),
  userImage: text("user_image"),
  description: text("description"),
  messagingActive: boolean("messaging_active"),
  refreshDaysRemaining: integer("refresh_days_remaining"),
  refreshRequired: timestamp("refresh_required"),
  accountType: text("account_type"), // business, personal, corporate, etc.
  usedQuota: integer("used_quota"), // Instagram quota usage
  isConnected: boolean("is_connected").default(true),
  accessToken: text("access_token"),
  rawData: jsonb("raw_data"), // Store full account data from Ayrshare
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const posts = pgTable("posts", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id),
  ayrshareId: text("ayrshare_id"), // ID from Ayrshare API
  content: text("content").notNull(),
  platforms: jsonb("platforms").$type<string[]>(), // Array of platform names
  mediaUrls: jsonb("media_urls").$type<string[]>(), // Array of media URLs
  scheduledAt: timestamp("scheduled_at"),
  publishedAt: timestamp("published_at"),
  status: text("status").notNull().default("draft"), // draft, scheduled, published, failed
  metrics: jsonb("metrics").$type<Record<string, any>>(), // Engagement metrics
  createdAt: timestamp("created_at").defaultNow(),
});

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id),
  platform: text("platform").notNull(),
  conversationId: text("conversation_id").notNull(),
  senderId: text("sender_id").notNull(),
  senderName: text("sender_name").notNull(),
  content: text("content").notNull(),
  isRead: boolean("is_read").default(false),
  isFromUser: boolean("is_from_user").default(false), // true if sent by us
  createdAt: timestamp("created_at").defaultNow(),
});

export const comments = pgTable("comments", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id),
  postId: integer("post_id").references(() => posts.id),
  platform: text("platform").notNull(),
  commentId: text("comment_id").notNull(), // Platform-specific comment ID
  authorName: text("author_name").notNull(),
  content: text("content").notNull(),
  isRead: boolean("is_read").default(false),
  hasReplied: boolean("has_replied").default(false),
  likes: integer("likes").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const analytics = pgTable("analytics", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id),
  platform: text("platform").notNull(),
  date: timestamp("date").notNull(),
  metrics: jsonb("metrics").$type<Record<string, any>>(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Platform analytics - stores aggregated metrics for each platform
export const platformAnalytics = pgTable("platform_analytics", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id),
  platform: varchar("platform").notNull(), // bluesky, facebook, instagram, etc.
  
  // Common metrics across platforms
  followersCount: integer("followers_count"),
  followingCount: integer("following_count"),
  postsCount: integer("posts_count"),
  likesCount: integer("likes_count"),
  commentsCount: integer("comments_count"),
  sharesCount: integer("shares_count"),
  viewsCount: integer("views_count"),
  impressionsCount: integer("impressions_count"),
  engagementRate: doublePrecision("engagement_rate"),
  
  // Profile information
  displayName: varchar("display_name"),
  username: varchar("username"),
  bio: text("bio"),
  profileImageUrl: text("profile_image_url"),
  isVerified: boolean("is_verified"),
  isBusinessAccount: boolean("is_business_account"),
  
  // Timestamps from platform
  lastUpdated: timestamp("last_updated"),
  nextUpdate: timestamp("next_update"),
  dataCreatedAt: timestamp("data_created_at"),
  
  // Store raw JSON data for platform-specific metrics
  rawData: jsonb("raw_data").$type<Record<string, any>>(),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  // Unique constraint to support upsert operations
  userPlatformUnique: uniqueIndex("user_platform_unique").on(table.userId, table.platform),
}));

// Audience demographics - stores demographic breakdowns
export const audienceDemographics = pgTable("audience_demographics", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id),
  platform: varchar("platform").notNull(),
  
  // Geographic data
  city: varchar("city"),
  country: varchar("country"),
  
  // Age and gender demographics
  ageRange: varchar("age_range"), // e.g., "18-24", "25-34"
  gender: varchar("gender"), // M, F, Other
  
  // Percentage or count
  percentage: doublePrecision("percentage"),
  count: integer("count"),
  
  // Engagement demographics
  isEngaged: boolean("is_engaged").default(false),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  // Unique constraint to support upsert operations
  userPlatformDemographicsUnique: uniqueIndex("user_platform_demographics_unique").on(table.userId, table.platform, table.ageRange, table.gender),
}));

// Video/Media Analytics - for platforms with video content
export const mediaAnalytics = pgTable("media_analytics", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id),
  platform: varchar("platform").notNull(),
  
  // Media identification
  mediaId: varchar("media_id"),
  mediaType: varchar("media_type"), // video, image, story, etc.
  
  // Video metrics
  viewTime: integer("view_time"), // milliseconds
  averageViewTime: integer("average_view_time"),
  averageViewPercentage: doublePrecision("average_view_percentage"),
  
  // Engagement metrics
  views: integer("views"),
  uniqueViews: integer("unique_views"),
  likes: integer("likes"),
  comments: integer("comments"),
  shares: integer("shares"),
  saves: integer("saves"),
  favorites: integer("favorites"),
  
  // Platform-specific metrics
  organicViews: integer("organic_views"),
  paidViews: integer("paid_views"),
  viralViews: integer("viral_views"),
  
  // Interactive metrics
  clickThroughRate: doublePrecision("click_through_rate"),
  completionRate: doublePrecision("completion_rate"),
  
  // Store platform-specific data
  rawData: jsonb("raw_data").$type<Record<string, any>>(),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Business Profile Analytics - for business-specific metrics
export const businessAnalytics = pgTable("business_analytics", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id),
  platform: varchar("platform").notNull(),
  
  // Business actions
  websiteClicks: integer("website_clicks"),
  callClicks: integer("call_clicks"),
  directionRequests: integer("direction_requests"),
  bookings: integer("bookings"),
  foodOrders: integer("food_orders"),
  
  // Business impressions by device/location
  desktopSearchImpressions: integer("desktop_search_impressions"),
  desktopMapsImpressions: integer("desktop_maps_impressions"),
  mobileSearchImpressions: integer("mobile_search_impressions"),
  mobileMapsImpressions: integer("mobile_maps_impressions"),
  
  // Business conversations
  conversations: integer("conversations"),
  unreadMessages: integer("unread_messages"),
  
  // Store business-specific data
  rawData: jsonb("raw_data").$type<Record<string, any>>(),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  // Unique constraint to support upsert operations
  userPlatformBusinessUnique: uniqueIndex("user_platform_business_unique").on(table.userId, table.platform),
}));

// Platform Performance Metrics - time-series data
export const performanceMetrics = pgTable("performance_metrics", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id),
  platform: varchar("platform").notNull(),
  
  // Time period
  period: varchar("period"), // daily, weekly, monthly, quarterly
  periodStart: timestamp("period_start"),
  periodEnd: timestamp("period_end"),
  
  // Growth metrics
  followersGained: integer("followers_gained"),
  followersLost: integer("followers_lost"),
  netFollowerGrowth: integer("net_follower_growth"),
  
  // Content metrics
  postsPublished: integer("posts_published"),
  totalReach: integer("total_reach"),
  totalImpressions: integer("total_impressions"),
  totalEngagements: integer("total_engagements"),
  
  // Engagement rates
  engagementRate: doublePrecision("engagement_rate"),
  reachRate: doublePrecision("reach_rate"),
  impressionRate: doublePrecision("impression_rate"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Post History from Ayrshare API - stores complete post history and tracking
export const postHistory = pgTable("post_history", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id),
  
  // Ayrshare post identifiers
  ayrshareId: varchar("ayrshare_id").notNull(), // Ayrshare top-level post ID
  refId: varchar("ref_id"), // Reference ID for tracking
  
  // Post content
  post: text("post").notNull(),
  platforms: text("platforms").array().notNull(), // Array of platform names
  mediaUrls: text("media_urls").array(), // Array of media URLs
  urls: text("urls").array(), // Array of URLs in post
  
  // Scheduling and timing
  type: varchar("type").notNull(), // "now", "scheduled", etc.
  scheduleDate: timestamp("schedule_date"),
  created: timestamp("created").notNull(),
  
  // Status and approval workflow
  status: varchar("status").notNull(), // "success", "failed", "awaiting approval", "deleted"
  approved: boolean("approved"),
  approvedBy: varchar("approved_by"),
  approvedDate: timestamp("approved_date"),
  rejectedBy: varchar("rejected_by"),
  rejectedDate: timestamp("rejected_date"),
  requiresApproval: boolean("requires_approval").default(false),
  
  // Post metadata
  notes: text("notes"), // Reference notes set via /post
  profileTitle: varchar("profile_title"),
  shortenLinks: boolean("shorten_links").default(false),
  
  // Platform-specific data (stored as JSON)
  postIds: jsonb("post_ids").$type<Array<{
    platform: string;
    id: string;
    status: string;
    postUrl?: string;
    isVideo?: boolean;
  }>>(), // Array of platform-specific post data
  errors: jsonb("errors").$type<string[]>(), // Array of error messages
  
  // Full response data for reference
  rawData: jsonb("raw_data").$type<Record<string, any>>(),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  // Index for efficient queries
  ayrshareIdIndex: index("post_history_ayrshare_id_idx").on(table.ayrshareId),
  userIdIndex: index("post_history_user_id_idx").on(table.userId),
  statusIndex: index("post_history_status_idx").on(table.status),
  scheduleDateIndex: index("post_history_schedule_date_idx").on(table.scheduleDate),
}));

// Insert schemas for Replit Auth
export const insertUserSchema = createInsertSchema(users).omit({
  createdAt: true,
  updatedAt: true,
});

export const insertUserProfileSchema = createInsertSchema(userProfiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSocialAccountSchema = createInsertSchema(socialAccounts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPostSchema = createInsertSchema(posts).omit({
  id: true,
  createdAt: true,
  publishedAt: true,
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});

export const insertCommentSchema = createInsertSchema(comments).omit({
  id: true,
  createdAt: true,
});

export const insertAnalyticsSchema = createInsertSchema(analytics).omit({
  id: true,
  createdAt: true,
});

// New analytics schemas
export const insertPlatformAnalyticsSchema = createInsertSchema(platformAnalytics).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAudienceDemographicsSchema = createInsertSchema(audienceDemographics).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertMediaAnalyticsSchema = createInsertSchema(mediaAnalytics).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertBusinessAnalyticsSchema = createInsertSchema(businessAnalytics).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPerformanceMetricsSchema = createInsertSchema(performanceMetrics).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPostHistorySchema = createInsertSchema(postHistory).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type UpsertUser = typeof users.$inferInsert;

export type UserProfile = typeof userProfiles.$inferSelect;
export type InsertUserProfile = z.infer<typeof insertUserProfileSchema>;

export type SocialAccount = typeof socialAccounts.$inferSelect;
export type InsertSocialAccount = z.infer<typeof insertSocialAccountSchema>;

export type Post = typeof posts.$inferSelect;
export type InsertPost = z.infer<typeof insertPostSchema>;

export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;

export type Comment = typeof comments.$inferSelect;
export type InsertComment = z.infer<typeof insertCommentSchema>;

export type Analytics = typeof analytics.$inferSelect;
export type InsertAnalytics = z.infer<typeof insertAnalyticsSchema>;

// New analytics types
export type PlatformAnalytics = typeof platformAnalytics.$inferSelect;
export type InsertPlatformAnalytics = z.infer<typeof insertPlatformAnalyticsSchema>;

export type AudienceDemographics = typeof audienceDemographics.$inferSelect;
export type InsertAudienceDemographics = z.infer<typeof insertAudienceDemographicsSchema>;

export type MediaAnalytics = typeof mediaAnalytics.$inferSelect;
export type InsertMediaAnalytics = z.infer<typeof insertMediaAnalyticsSchema>;

export type BusinessAnalytics = typeof businessAnalytics.$inferSelect;
export type InsertBusinessAnalytics = z.infer<typeof insertBusinessAnalyticsSchema>;

export type PerformanceMetrics = typeof performanceMetrics.$inferSelect;
export type InsertPerformanceMetrics = z.infer<typeof insertPerformanceMetricsSchema>;

export type PostHistory = typeof postHistory.$inferSelect;
export type InsertPostHistory = z.infer<typeof insertPostHistorySchema>;
