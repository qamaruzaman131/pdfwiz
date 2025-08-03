import {
  users,
  pdfFiles,
  processingTasks,
  annotations,
  type User,
  type UpsertUser,
  type PdfFile,
  type InsertPdfFile,
  type ProcessingTask,
  type InsertProcessingTask,
  type Annotation,
  type InsertAnnotation,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and } from "drizzle-orm";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // PDF file operations
  createPdfFile(file: InsertPdfFile): Promise<PdfFile>;
  getPdfFile(id: string): Promise<PdfFile | undefined>;
  getUserPdfFiles(userId: string): Promise<PdfFile[]>;
  updatePdfFile(id: string, updates: Partial<PdfFile>): Promise<PdfFile>;
  deletePdfFile(id: string): Promise<void>;
  
  // Processing task operations
  createProcessingTask(task: InsertProcessingTask): Promise<ProcessingTask>;
  getProcessingTask(id: string): Promise<ProcessingTask | undefined>;
  getUserProcessingTasks(userId: string): Promise<ProcessingTask[]>;
  updateProcessingTask(id: string, updates: Partial<ProcessingTask>): Promise<ProcessingTask>;
  
  // Annotation operations
  createAnnotation(annotation: InsertAnnotation): Promise<Annotation>;
  getFileAnnotations(fileId: string): Promise<Annotation[]>;
  updateAnnotation(id: string, updates: Partial<Annotation>): Promise<Annotation>;
  deleteAnnotation(id: string): Promise<void>;
  
  // Statistics
  getUserStats(userId: string): Promise<{
    totalFiles: number;
    storageUsed: number;
    tasksToday: number;
    totalDownloads: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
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

  // PDF file operations
  async createPdfFile(file: InsertPdfFile): Promise<PdfFile> {
    const [newFile] = await db.insert(pdfFiles).values(file).returning();
    return newFile;
  }

  async getPdfFile(id: string): Promise<PdfFile | undefined> {
    const [file] = await db.select().from(pdfFiles).where(eq(pdfFiles.id, id));
    return file;
  }

  async getUserPdfFiles(userId: string): Promise<PdfFile[]> {
    return await db
      .select()
      .from(pdfFiles)
      .where(eq(pdfFiles.userId, userId))
      .orderBy(desc(pdfFiles.updatedAt));
  }

  async updatePdfFile(id: string, updates: Partial<PdfFile>): Promise<PdfFile> {
    const [updatedFile] = await db
      .update(pdfFiles)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(pdfFiles.id, id))
      .returning();
    return updatedFile;
  }

  async deletePdfFile(id: string): Promise<void> {
    await db.delete(pdfFiles).where(eq(pdfFiles.id, id));
  }

  // Processing task operations
  async createProcessingTask(task: InsertProcessingTask): Promise<ProcessingTask> {
    const [newTask] = await db.insert(processingTasks).values(task).returning();
    return newTask;
  }

  async getProcessingTask(id: string): Promise<ProcessingTask | undefined> {
    const [task] = await db.select().from(processingTasks).where(eq(processingTasks.id, id));
    return task;
  }

  async getUserProcessingTasks(userId: string): Promise<ProcessingTask[]> {
    return await db
      .select()
      .from(processingTasks)
      .where(eq(processingTasks.userId, userId))
      .orderBy(desc(processingTasks.createdAt));
  }

  async updateProcessingTask(id: string, updates: Partial<ProcessingTask>): Promise<ProcessingTask> {
    const [updatedTask] = await db
      .update(processingTasks)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(processingTasks.id, id))
      .returning();
    return updatedTask;
  }

  // Annotation operations
  async createAnnotation(annotation: InsertAnnotation): Promise<Annotation> {
    const [newAnnotation] = await db.insert(annotations).values(annotation).returning();
    return newAnnotation;
  }

  async getFileAnnotations(fileId: string): Promise<Annotation[]> {
    return await db
      .select()
      .from(annotations)
      .where(eq(annotations.fileId, fileId))
      .orderBy(desc(annotations.createdAt));
  }

  async updateAnnotation(id: string, updates: Partial<Annotation>): Promise<Annotation> {
    const [updatedAnnotation] = await db
      .update(annotations)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(annotations.id, id))
      .returning();
    return updatedAnnotation;
  }

  async deleteAnnotation(id: string): Promise<void> {
    await db.delete(annotations).where(eq(annotations.id, id));
  }

  // Statistics
  async getUserStats(userId: string): Promise<{
    totalFiles: number;
    storageUsed: number;
    tasksToday: number;
    totalDownloads: number;
  }> {
    const userFiles = await this.getUserPdfFiles(userId);
    const totalFiles = userFiles.length;
    const storageUsed = userFiles.reduce((total, file) => total + file.fileSize, 0);
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const tasksToday = await db
      .select()
      .from(processingTasks)
      .where(
        and(
          eq(processingTasks.userId, userId),
          // Note: This is a simplified query - in production you'd use proper date filtering
        )
      );

    return {
      totalFiles,
      storageUsed,
      tasksToday: tasksToday.length,
      totalDownloads: 0, // This would be tracked separately in a real app
    };
  }
}

export const storage = new DatabaseStorage();
