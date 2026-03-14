# SocialFlow - Social Media Management Platform

## Overview

SocialFlow is a comprehensive social media management platform built as a full-stack web application. It integrates with the Ayrshare API to provide unified social media posting, scheduling, and management across 13+ social platforms including Facebook, Instagram, X (Twitter), LinkedIn, TikTok, and more. The application enables users to create, schedule, and publish content while managing engagement through comments and direct messages.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized builds
- **UI Framework**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design system
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query (React Query) for server state management
- **Form Handling**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with Express.js REST API
- **Language**: TypeScript with ES modules
- **Database**: PostgreSQL with Drizzle ORM
- **Database Provider**: Neon Database (serverless PostgreSQL)
- **External Integration**: Ayrshare API for social media operations
- **Session Management**: Connect-pg-simple for PostgreSQL session storage

### Monorepo Structure
```
├── client/          # React frontend application
├── server/          # Express.js backend API
├── shared/          # Shared TypeScript schemas and types
├── migrations/      # Database migration files
└── attached_assets/ # Documentation and static assets
```

## Key Components

### Database Schema (shared/schema.ts)
- **Users**: Basic user authentication and profiles
- **Social Accounts**: Connected social media platform accounts
- **Posts**: Content posts with scheduling and metrics
- **Messages**: Direct messages from social platforms
- **Comments**: Social media post comments and engagement
- **Analytics**: Performance metrics and engagement data

### API Integration Layer
- **Ayrshare Service**: Centralized integration with Ayrshare REST API
- **Platform Support**: 13 social networks with unified interface
- **Content Publishing**: Multi-platform posting with media support
- **Scheduling**: Time-based post scheduling and automation
- **Analytics**: Engagement metrics and performance tracking

### User Interface Components
- **Dashboard**: Overview of metrics, recent activity, and key statistics
- **Content Calendar**: Visual scheduling interface for planned posts
- **Upload Interface**: Multi-platform content creation and publishing
- **Message Management**: Unified inbox for social media messages
- **Comment Management**: Centralized comment moderation and response

## Data Flow

1. **Content Creation**: Users create posts through the Upload page with platform selection
2. **API Processing**: Frontend sends post data to Express API
3. **Ayrshare Integration**: Backend processes content through Ayrshare API
4. **Database Storage**: Post metadata and status stored in PostgreSQL
5. **Real-time Updates**: TanStack Query manages cache invalidation and UI updates
6. **Analytics Collection**: Engagement metrics retrieved and stored for reporting

## External Dependencies

### Core Dependencies
- **@neondatabase/serverless**: Serverless PostgreSQL database driver
- **drizzle-orm**: Type-safe database ORM with schema validation
- **@tanstack/react-query**: Server state management and caching
- **@radix-ui/***: Accessible UI component primitives
- **tailwindcss**: Utility-first CSS framework
- **zod**: Runtime type validation and schema definition

### Development Tools
- **vite**: Fast build tool with HMR support
- **tsx**: TypeScript execution for development
- **esbuild**: Fast JavaScript bundler for production
- **@replit/vite-plugin-***: Replit-specific development enhancements

### API Integration
- **Ayrshare API**: Third-party service for social media management
- **Environment Variables**: AYRSHARE_API_KEY for authentication

## Deployment Strategy

### Development Environment
- **Hot Module Replacement**: Vite dev server with instant updates
- **TypeScript Compilation**: Real-time type checking and validation
- **Database Migrations**: Drizzle-kit for schema management
- **Environment Configuration**: Separate development and production settings

### Production Build
- **Frontend**: Vite build output to `dist/public`
- **Backend**: esbuild compilation to `dist/index.js`
- **Database**: PostgreSQL with connection pooling
- **Static Assets**: Served through Express static middleware

### Database Management
- **Schema Migrations**: Version-controlled database schema changes
- **Connection Management**: Pooled connections through Neon serverless
- **Data Validation**: Zod schemas for runtime type safety

## Changelog
- June 30, 2025. Initial setup

## User Preferences

Preferred communication style: Simple, everyday language.