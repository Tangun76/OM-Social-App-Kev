import { 
  users, 
  userProfiles,
  socialAccounts, 
  posts, 
  messages, 
  comments, 
  analytics,
  platformAnalytics,
  audienceDemographics,
  mediaAnalytics,
  businessAnalytics,
  performanceMetrics,
  postHistory,
  type User, 
  type InsertUser,
  type UpsertUser,
  type UserProfile,
  type InsertUserProfile,
  type SocialAccount,
  type InsertSocialAccount,
  type Post,
  type InsertPost,
  type Message,
  type InsertMessage,
  type Comment,
  type InsertComment,
  type Analytics,
  type InsertAnalytics,
  type PlatformAnalytics,
  type InsertPlatformAnalytics,
  type AudienceDemographics,
  type InsertAudienceDemographics,
  type MediaAnalytics,
  type InsertMediaAnalytics,
  type BusinessAnalytics,
  type InsertBusinessAnalytics,
  type PerformanceMetrics,
  type InsertPerformanceMetrics,
  type PostHistory,
  type InsertPostHistory
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc } from "drizzle-orm";

export interface IStorage {
  // Users (for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserAyrshareProfile(userId: string, profileKey: string, refId: string): Promise<User | undefined>;

  // User Profiles (Ayrshare profile data)
  getUserProfile(userId: string): Promise<UserProfile | undefined>;
  upsertUserProfile(profile: InsertUserProfile): Promise<UserProfile>;
  updateSocialAccountsFromAyrshare(userId: string, displayNames: any[]): Promise<void>;

  // Social Accounts
  getSocialAccounts(userId: string): Promise<SocialAccount[]>;
  getSocialAccount(id: number): Promise<SocialAccount | undefined>;
  createSocialAccount(account: InsertSocialAccount): Promise<SocialAccount>;
  updateSocialAccount(id: number, updates: Partial<SocialAccount>): Promise<SocialAccount | undefined>;
  deleteSocialAccount(id: number): Promise<boolean>;

  // Posts
  getPosts(userId: string): Promise<Post[]>;
  getPost(id: number): Promise<Post | undefined>;
  createPost(post: InsertPost): Promise<Post>;
  updatePost(id: number, updates: Partial<Post>): Promise<Post | undefined>;
  deletePost(id: number): Promise<boolean>;

  // Messages
  getMessages(userId: string): Promise<Message[]>;
  getMessagesByConversation(userId: string, conversationId: string): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  markMessageAsRead(id: number): Promise<boolean>;

  // Comments
  getComments(userId: string): Promise<Comment[]>;
  getComment(id: number): Promise<Comment | undefined>;
  createComment(comment: InsertComment): Promise<Comment>;
  markCommentAsRead(id: number): Promise<boolean>;
  markCommentAsReplied(id: number): Promise<boolean>;

  // Analytics
  getAnalytics(userId: string, platform?: string): Promise<Analytics[]>;
  createAnalytics(analytics: InsertAnalytics): Promise<Analytics>;

  // Platform Analytics
  getPlatformAnalytics(userId: string, platform?: string): Promise<PlatformAnalytics[]>;
  upsertPlatformAnalytics(analytics: InsertPlatformAnalytics): Promise<PlatformAnalytics>;
  
  // Audience Demographics
  getAudienceDemographics(userId: string, platform?: string): Promise<AudienceDemographics[]>;
  upsertAudienceDemographics(demographics: InsertAudienceDemographics): Promise<AudienceDemographics>;
  
  // Media Analytics
  getMediaAnalytics(userId: string, platform?: string): Promise<MediaAnalytics[]>;
  upsertMediaAnalytics(analytics: InsertMediaAnalytics): Promise<MediaAnalytics>;
  
  // Business Analytics
  getBusinessAnalytics(userId: string, platform?: string): Promise<BusinessAnalytics[]>;
  upsertBusinessAnalytics(analytics: InsertBusinessAnalytics): Promise<BusinessAnalytics>;
  
  // Performance Metrics
  getPerformanceMetrics(userId: string, platform?: string, period?: string): Promise<PerformanceMetrics[]>;
  upsertPerformanceMetrics(metrics: InsertPerformanceMetrics): Promise<PerformanceMetrics>;
  
  // Post History from Ayrshare
  getPostHistory(userId: string, options?: { limit?: number; offset?: number; status?: string }): Promise<PostHistory[]>;
  getPostHistoryByAyrshareId(ayrshareId: string): Promise<PostHistory | undefined>;
  createPostHistory(postHistory: InsertPostHistory): Promise<PostHistory>;
  updatePostHistory(id: number, updates: Partial<PostHistory>): Promise<PostHistory | undefined>;
  syncPostHistoryFromAyrshare(userId: string, historyData: any[]): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // Users (for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUserAyrshareProfile(userId: string, profileKey: string, refId: string): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({
        ayrshareProfileKey: profileKey,
        ayrshareRefId: refId,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  // User Profiles (Ayrshare profile data)
  async getUserProfile(userId: string): Promise<UserProfile | undefined> {
    const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, userId));
    return profile || undefined;
  }

  async upsertUserProfile(profileData: InsertUserProfile): Promise<UserProfile> {
    const [profile] = await db
      .insert(userProfiles)
      .values(profileData)
      .onConflictDoUpdate({
        target: userProfiles.userId,
        set: {
          ...profileData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return profile;
  }

  async updateSocialAccountsFromAyrshare(userId: string, displayNames: any[]): Promise<void> {
    // Clear existing social accounts for this user
    await db.delete(socialAccounts).where(eq(socialAccounts.userId, userId));

    // Insert new social accounts from Ayrshare data
    if (displayNames.length > 0) {
      const accountsToInsert = displayNames.map((account) => ({
        userId,
        platform: account.platform,
        accountId: account.id || account.placeId || account.username || account.displayName,
        accountName: account.displayName || account.username || account.pageName || account.platform,
        displayName: account.displayName,
        username: account.username,
        profileUrl: account.profileUrl,
        userImage: account.userImage,
        description: account.description,
        messagingActive: account.messagingActive || false,
        refreshDaysRemaining: account.refreshDaysRemaining,
        refreshRequired: account.refreshRequired ? new Date(account.refreshRequired) : null,
        accountType: account.type,
        usedQuota: account.usedQuota,
        rawData: account,
      }));

      await db.insert(socialAccounts).values(accountsToInsert);
    }
  }

  // Social Accounts
  async getSocialAccounts(userId: string): Promise<SocialAccount[]> {
    return await db.select().from(socialAccounts).where(eq(socialAccounts.userId, userId));
  }

  async getSocialAccount(id: number): Promise<SocialAccount | undefined> {
    const [account] = await db.select().from(socialAccounts).where(eq(socialAccounts.id, id));
    return account || undefined;
  }

  async createSocialAccount(insertAccount: InsertSocialAccount): Promise<SocialAccount> {
    const [account] = await db
      .insert(socialAccounts)
      .values(insertAccount)
      .returning();
    return account;
  }

  async updateSocialAccount(id: number, updates: Partial<SocialAccount>): Promise<SocialAccount | undefined> {
    const [account] = await db
      .update(socialAccounts)
      .set(updates)
      .where(eq(socialAccounts.id, id))
      .returning();
    return account || undefined;
  }

  async deleteSocialAccount(id: number): Promise<boolean> {
    const result = await db.delete(socialAccounts).where(eq(socialAccounts.id, id));
    return result.rowCount! > 0;
  }

  // Posts
  async getPosts(userId: string): Promise<Post[]> {
    return await db.select().from(posts).where(eq(posts.userId, userId));
  }

  async getPost(id: number): Promise<Post | undefined> {
    const [post] = await db.select().from(posts).where(eq(posts.id, id));
    return post || undefined;
  }

  async createPost(insertPost: InsertPost): Promise<Post> {
    const [post] = await db
      .insert(posts)
      .values(insertPost)
      .returning();
    return post;
  }

  async updatePost(id: number, updates: Partial<Post>): Promise<Post | undefined> {
    const [post] = await db
      .update(posts)
      .set(updates)
      .where(eq(posts.id, id))
      .returning();
    return post || undefined;
  }

  async deletePost(id: number): Promise<boolean> {
    const result = await db.delete(posts).where(eq(posts.id, id));
    return result.rowCount! > 0;
  }

  // Messages
  async getMessages(userId: string): Promise<Message[]> {
    return await db.select().from(messages).where(eq(messages.userId, userId));
  }

  async getMessagesByConversation(userId: string, conversationId: string): Promise<Message[]> {
    return await db.select().from(messages)
      .where(and(eq(messages.userId, userId), eq(messages.conversationId, conversationId)));
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const [message] = await db
      .insert(messages)
      .values(insertMessage)
      .returning();
    return message;
  }

  async markMessageAsRead(id: number): Promise<boolean> {
    const result = await db
      .update(messages)
      .set({ isRead: true })
      .where(eq(messages.id, id));
    return result.rowCount! > 0;
  }

  // Comments
  async getComments(userId: string): Promise<Comment[]> {
    return await db.select().from(comments).where(eq(comments.userId, userId));
  }

  async getComment(id: number): Promise<Comment | undefined> {
    const [comment] = await db.select().from(comments).where(eq(comments.id, id));
    return comment || undefined;
  }

  async createComment(insertComment: InsertComment): Promise<Comment> {
    const [comment] = await db
      .insert(comments)
      .values(insertComment)
      .returning();
    return comment;
  }

  async markCommentAsRead(id: number): Promise<boolean> {
    const result = await db
      .update(comments)
      .set({ isRead: true })
      .where(eq(comments.id, id));
    return result.rowCount! > 0;
  }

  async markCommentAsReplied(id: number): Promise<boolean> {
    const result = await db
      .update(comments)
      .set({ hasReplied: true })
      .where(eq(comments.id, id));
    return result.rowCount! > 0;
  }

  // Analytics
  async getAnalytics(userId: string, platform?: string): Promise<Analytics[]> {
    if (platform) {
      return await db.select().from(analytics).where(
        and(
          eq(analytics.userId, userId),
          eq(analytics.platform, platform)
        )
      );
    }
    return await db.select().from(analytics).where(eq(analytics.userId, userId));
  }

  async createAnalytics(insertAnalytics: InsertAnalytics): Promise<Analytics> {
    const [analyticsRecord] = await db
      .insert(analytics)
      .values(insertAnalytics)
      .returning();
    return analyticsRecord;
  }

  // Platform Analytics
  async getPlatformAnalytics(userId: string, platform?: string): Promise<PlatformAnalytics[]> {
    if (platform) {
      return await db.select().from(platformAnalytics).where(
        and(
          eq(platformAnalytics.userId, userId),
          eq(platformAnalytics.platform, platform)
        )
      );
    }
    return await db.select().from(platformAnalytics).where(eq(platformAnalytics.userId, userId));
  }

  async upsertPlatformAnalytics(analytics: InsertPlatformAnalytics): Promise<PlatformAnalytics> {
    const [analyticsRecord] = await db
      .insert(platformAnalytics)
      .values({
        ...analytics,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [platformAnalytics.userId, platformAnalytics.platform],
        set: {
          ...analytics,
          updatedAt: new Date(),
        },
      })
      .returning();
    return analyticsRecord;
  }
  
  // Audience Demographics
  async getAudienceDemographics(userId: string, platform?: string): Promise<AudienceDemographics[]> {
    if (platform) {
      return await db.select().from(audienceDemographics).where(
        and(
          eq(audienceDemographics.userId, userId),
          eq(audienceDemographics.platform, platform)
        )
      );
    }
    return await db.select().from(audienceDemographics).where(eq(audienceDemographics.userId, userId));
  }

  async upsertAudienceDemographics(demographics: InsertAudienceDemographics): Promise<AudienceDemographics> {
    const [demographicsRecord] = await db
      .insert(audienceDemographics)
      .values({
        ...demographics,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [audienceDemographics.userId, audienceDemographics.platform, audienceDemographics.ageRange, audienceDemographics.gender],
        set: {
          ...demographics,
          updatedAt: new Date(),
        },
      })
      .returning();
    return demographicsRecord;
  }
  
  // Media Analytics
  async getMediaAnalytics(userId: string, platform?: string): Promise<MediaAnalytics[]> {
    if (platform) {
      return await db.select().from(mediaAnalytics).where(
        and(
          eq(mediaAnalytics.userId, userId),
          eq(mediaAnalytics.platform, platform)
        )
      );
    }
    return await db.select().from(mediaAnalytics).where(eq(mediaAnalytics.userId, userId));
  }

  async upsertMediaAnalytics(analytics: InsertMediaAnalytics): Promise<MediaAnalytics> {
    const [analyticsRecord] = await db
      .insert(mediaAnalytics)
      .values({
        ...analytics,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [mediaAnalytics.userId, mediaAnalytics.platform, mediaAnalytics.mediaId],
        set: {
          ...analytics,
          updatedAt: new Date(),
        },
      })
      .returning();
    return analyticsRecord;
  }
  
  // Business Analytics
  async getBusinessAnalytics(userId: string, platform?: string): Promise<BusinessAnalytics[]> {
    if (platform) {
      return await db.select().from(businessAnalytics).where(
        and(
          eq(businessAnalytics.userId, userId),
          eq(businessAnalytics.platform, platform)
        )
      );
    }
    return await db.select().from(businessAnalytics).where(eq(businessAnalytics.userId, userId));
  }

  async upsertBusinessAnalytics(analytics: InsertBusinessAnalytics): Promise<BusinessAnalytics> {
    const [analyticsRecord] = await db
      .insert(businessAnalytics)
      .values({
        ...analytics,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [businessAnalytics.userId, businessAnalytics.platform],
        set: {
          ...analytics,
          updatedAt: new Date(),
        },
      })
      .returning();
    return analyticsRecord;
  }
  
  // Performance Metrics
  async getPerformanceMetrics(userId: string, platform?: string, period?: string): Promise<PerformanceMetrics[]> {
    const conditions = [eq(performanceMetrics.userId, userId)];
    if (platform) {
      conditions.push(eq(performanceMetrics.platform, platform));
    }
    if (period) {
      conditions.push(eq(performanceMetrics.period, period));
    }
    return await db.select().from(performanceMetrics).where(and(...conditions));
  }

  async upsertPerformanceMetrics(metrics: InsertPerformanceMetrics): Promise<PerformanceMetrics> {
    const [metricsRecord] = await db
      .insert(performanceMetrics)
      .values({
        ...metrics,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [performanceMetrics.userId, performanceMetrics.platform, performanceMetrics.period, performanceMetrics.periodStart],
        set: {
          ...metrics,
          updatedAt: new Date(),
        },
      })
      .returning();
    return metricsRecord;
  }

  // Post History Methods
  async getPostHistory(userId: string, options: { limit?: number; offset?: number; status?: string } = {}): Promise<PostHistory[]> {
    const { limit = 50, offset = 0, status } = options;
    
    let query = db.select().from(postHistory)
      .where(eq(postHistory.userId, userId))
      .orderBy(desc(postHistory.created))
      .limit(limit)
      .offset(offset);
    
    if (status) {
      query = query.where(eq(postHistory.status, status));
    }
    
    return await query;
  }

  async getPostHistoryByAyrshareId(ayrshareId: string): Promise<PostHistory | undefined> {
    const [historyRecord] = await db.select().from(postHistory)
      .where(eq(postHistory.ayrshareId, ayrshareId));
    return historyRecord;
  }

  async createPostHistory(historyData: InsertPostHistory): Promise<PostHistory> {
    const [historyRecord] = await db.insert(postHistory)
      .values({
        ...historyData,
        updatedAt: new Date(),
      })
      .returning();
    return historyRecord;
  }

  async updatePostHistory(id: number, updates: Partial<PostHistory>): Promise<PostHistory | undefined> {
    const [updatedRecord] = await db.update(postHistory)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(postHistory.id, id))
      .returning();
    return updatedRecord;
  }

  async syncPostHistoryFromAyrshare(userId: string, historyData: any[]): Promise<void> {
    console.log(`Syncing ${historyData.length} post history records for user ${userId}`);
    
    for (const historyItem of historyData) {
      try {
        // Check if post already exists
        const existingPost = await this.getPostHistoryByAyrshareId(historyItem.id);
        
        // Parse schedule date
        let scheduleDate: Date | null = null;
        if (historyItem.scheduleDate) {
          if (typeof historyItem.scheduleDate === 'string') {
            scheduleDate = new Date(historyItem.scheduleDate);
          } else if (historyItem.scheduleDate.utc) {
            scheduleDate = new Date(historyItem.scheduleDate.utc);
          } else if (historyItem.scheduleDate._seconds) {
            scheduleDate = new Date(historyItem.scheduleDate._seconds * 1000);
          }
        }

        const postHistoryData: InsertPostHistory = {
          userId,
          ayrshareId: historyItem.id,
          refId: historyItem.refId || null,
          post: historyItem.post || '',
          platforms: historyItem.platforms || [],
          mediaUrls: historyItem.mediaUrls || [],
          urls: historyItem.urls || [],
          type: historyItem.type || 'now',
          scheduleDate,
          created: new Date(historyItem.created),
          status: historyItem.status || 'success',
          approved: historyItem.approved || null,
          approvedBy: historyItem.approvedBy || null,
          approvedDate: historyItem.approvedDate ? new Date(historyItem.approvedDate) : null,
          rejectedBy: historyItem.rejectedBy || null,
          rejectedDate: historyItem.rejectedDate ? new Date(historyItem.rejectedDate) : null,
          requiresApproval: historyItem.requiresApproval || false,
          notes: historyItem.notes || null,
          profileTitle: historyItem.profileTitle || null,
          shortenLinks: historyItem.shortenLinks || false,
          postIds: historyItem.postIds || [],
          errors: historyItem.errors || [],
          rawData: historyItem,
        };

        if (existingPost) {
          // Update existing record
          await this.updatePostHistory(existingPost.id, postHistoryData);
          console.log(`Updated post history record for Ayrshare ID: ${historyItem.id}`);
        } else {
          // Create new record
          await this.createPostHistory(postHistoryData);
          console.log(`Created new post history record for Ayrshare ID: ${historyItem.id}`);
        }
      } catch (error) {
        console.error(`Error syncing post history item ${historyItem.id}:`, error);
      }
    }
  }
}

// Fallback MemStorage for development (can be removed once database is fully set up)
export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private socialAccounts: Map<number, SocialAccount>;
  private posts: Map<number, Post>;
  private messages: Map<number, Message>;
  private comments: Map<number, Comment>;
  private analytics: Map<number, Analytics>;
  private currentId: number;

  constructor() {
    this.users = new Map();
    this.socialAccounts = new Map();
    this.posts = new Map();
    this.messages = new Map();
    this.comments = new Map();
    this.analytics = new Map();
    this.currentId = 1;
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentId++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getSocialAccounts(userId: number): Promise<SocialAccount[]> {
    return Array.from(this.socialAccounts.values()).filter(
      (account) => account.userId === userId
    );
  }

  async getSocialAccount(id: number): Promise<SocialAccount | undefined> {
    return this.socialAccounts.get(id);
  }

  async createSocialAccount(insertAccount: InsertSocialAccount): Promise<SocialAccount> {
    const id = this.currentId++;
    const account: SocialAccount = { 
      ...insertAccount, 
      id,
      createdAt: new Date(),
      userId: insertAccount.userId || null,
      isConnected: insertAccount.isConnected ?? true,
      accessToken: insertAccount.accessToken || null
    };
    this.socialAccounts.set(id, account);
    return account;
  }

  async updateSocialAccount(id: number, updates: Partial<SocialAccount>): Promise<SocialAccount | undefined> {
    const account = this.socialAccounts.get(id);
    if (!account) return undefined;
    
    const updated = { ...account, ...updates };
    this.socialAccounts.set(id, updated);
    return updated;
  }

  async deleteSocialAccount(id: number): Promise<boolean> {
    return this.socialAccounts.delete(id);
  }

  async getPosts(userId: number): Promise<Post[]> {
    return Array.from(this.posts.values()).filter(
      (post) => post.userId === userId
    );
  }

  async getPost(id: number): Promise<Post | undefined> {
    return this.posts.get(id);
  }

  async createPost(insertPost: InsertPost): Promise<Post> {
    const id = this.currentId++;
    const post: Post = { 
      ...insertPost, 
      id,
      createdAt: new Date(),
      publishedAt: null,
      userId: insertPost.userId || null,
      status: insertPost.status || "draft",
      ayrshareId: insertPost.ayrshareId || null,
      platforms: insertPost.platforms || null,
      mediaUrls: insertPost.mediaUrls || null,
      scheduledAt: insertPost.scheduledAt || null,
      metrics: insertPost.metrics || null
    };
    this.posts.set(id, post);
    return post;
  }

  async updatePost(id: number, updates: Partial<Post>): Promise<Post | undefined> {
    const post = this.posts.get(id);
    if (!post) return undefined;
    
    const updated = { ...post, ...updates };
    this.posts.set(id, updated);
    return updated;
  }

  async deletePost(id: number): Promise<boolean> {
    return this.posts.delete(id);
  }

  async getMessages(userId: number): Promise<Message[]> {
    return Array.from(this.messages.values()).filter(
      (message) => message.userId === userId
    );
  }

  async getMessagesByConversation(userId: number, conversationId: string): Promise<Message[]> {
    return Array.from(this.messages.values()).filter(
      (message) => message.userId === userId && message.conversationId === conversationId
    );
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const id = this.currentId++;
    const message: Message = { 
      ...insertMessage, 
      id,
      createdAt: new Date()
    };
    this.messages.set(id, message);
    return message;
  }

  async markMessageAsRead(id: number): Promise<boolean> {
    const message = this.messages.get(id);
    if (!message) return false;
    
    message.isRead = true;
    this.messages.set(id, message);
    return true;
  }

  async getComments(userId: number): Promise<Comment[]> {
    return Array.from(this.comments.values()).filter(
      (comment) => comment.userId === userId
    );
  }

  async getComment(id: number): Promise<Comment | undefined> {
    return this.comments.get(id);
  }

  async createComment(insertComment: InsertComment): Promise<Comment> {
    const id = this.currentId++;
    const comment: Comment = { 
      ...insertComment, 
      id,
      createdAt: new Date()
    };
    this.comments.set(id, comment);
    return comment;
  }

  async markCommentAsRead(id: number): Promise<boolean> {
    const comment = this.comments.get(id);
    if (!comment) return false;
    
    comment.isRead = true;
    this.comments.set(id, comment);
    return true;
  }

  async markCommentAsReplied(id: number): Promise<boolean> {
    const comment = this.comments.get(id);
    if (!comment) return false;
    
    comment.hasReplied = true;
    this.comments.set(id, comment);
    return true;
  }

  async getAnalytics(userId: number, platform?: string): Promise<Analytics[]> {
    return Array.from(this.analytics.values()).filter(
      (analytics) => analytics.userId === userId && (!platform || analytics.platform === platform)
    );
  }

  async createAnalytics(insertAnalytics: InsertAnalytics): Promise<Analytics> {
    const id = this.currentId++;
    const analytics: Analytics = { 
      ...insertAnalytics, 
      id,
      createdAt: new Date()
    };
    this.analytics.set(id, analytics);
    return analytics;
  }
}

export const storage = new DatabaseStorage();
