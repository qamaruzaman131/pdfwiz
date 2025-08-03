# Overview

This is a full-stack PDF management and editing application built with modern web technologies. The application allows users to upload PDF files, edit them with various annotation tools, and manage their document library. It features a React-based frontend with shadcn/ui components, an Express.js backend with PostgreSQL database integration via Drizzle ORM, and uses Replit's authentication system for user management.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture

The client-side application is built with React and TypeScript, utilizing a component-based architecture with the following key design decisions:

- **UI Framework**: Uses shadcn/ui component library built on Radix UI primitives for consistent, accessible components
- **Routing**: Implements client-side routing with Wouter for a lightweight routing solution
- **State Management**: Leverages React Query (TanStack Query) for server state management and data fetching
- **Styling**: Uses Tailwind CSS with CSS variables for theming and responsive design
- **Build Tool**: Vite for fast development and optimized production builds

The application follows a page-based routing structure with protected routes for authenticated users:
- Landing page for unauthenticated users
- Dashboard for file overview and statistics
- Upload page for PDF file management
- Editor page for PDF annotation and editing

## Backend Architecture

The server-side application uses Express.js with TypeScript and follows these architectural patterns:

- **API Design**: RESTful API structure with route-based organization
- **Authentication**: Integrates with Replit's OpenID Connect authentication system using Passport.js
- **Session Management**: Uses PostgreSQL-backed session storage with connect-pg-simple
- **File Handling**: Implements multer for PDF file uploads with file validation and size limits
- **Error Handling**: Centralized error handling middleware for consistent API responses

## Database Architecture

The application uses PostgreSQL with Drizzle ORM for type-safe database operations:

- **Schema Design**: Relational database structure with separate tables for users, PDF files, processing tasks, and annotations
- **Migration System**: Drizzle Kit for database schema management and migrations
- **Connection Pooling**: Uses Neon serverless PostgreSQL with connection pooling for scalability

Key database entities:
- Users table for authentication data
- PDF files table for document metadata
- Processing tasks table for background operations
- Annotations table for PDF markup data
- Sessions table for authentication session storage

## File Storage Strategy

The application implements a local file storage system:
- Uploads directory for PDF file storage
- File validation for PDF format and size constraints
- Metadata tracking for file organization and retrieval

# External Dependencies

## Database Services
- **Neon PostgreSQL**: Serverless PostgreSQL database for data persistence
- **Drizzle ORM**: Type-safe database toolkit for schema management and queries

## Authentication Services
- **Replit Auth**: OpenID Connect authentication provider
- **Passport.js**: Authentication middleware for Express.js

## UI and Styling
- **shadcn/ui**: Component library built on Radix UI primitives
- **Radix UI**: Headless UI components for accessibility
- **Tailwind CSS**: Utility-first CSS framework
- **Lucide React**: Icon library

## Development Tools
- **Vite**: Build tool and development server
- **TypeScript**: Type safety across the application
- **React Query**: Server state management
- **Wouter**: Lightweight client-side routing

## File Processing
- **Multer**: Middleware for handling multipart/form-data file uploads
- **WebSocket**: For real-time communication (via Neon serverless)

The application is designed to run in the Replit environment with specific configurations for development and production deployments.