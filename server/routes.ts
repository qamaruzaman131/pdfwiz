import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import path from "path";
import fs from "fs/promises";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertPdfFileSchema, insertProcessingTaskSchema, insertAnnotationSchema } from "@shared/schema";

// Configure multer for file uploads
const uploadDir = path.join(process.cwd(), 'uploads');
const upload = multer({
  dest: uploadDir,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  },
});

// Ensure upload directory exists
async function ensureUploadDir() {
  try {
    await fs.access(uploadDir);
  } catch {
    await fs.mkdir(uploadDir, { recursive: true });
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  await ensureUploadDir();
  
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // PDF file routes
  app.post('/api/files/upload', isAuthenticated, upload.single('file'), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded' });
      }

      const userId = req.user.claims.sub;
      const file = req.file;
      
      // Move file to permanent location
      const filename = `${Date.now()}-${file.originalname}`;
      const permanentPath = path.join(uploadDir, filename);
      await fs.rename(file.path, permanentPath);

      const fileData = {
        userId,
        filename,
        originalName: file.originalname,
        fileSize: file.size,
        mimeType: file.mimetype,
        filePath: permanentPath,
      };

      const validatedData = insertPdfFileSchema.parse(fileData);
      const savedFile = await storage.createPdfFile(validatedData);

      res.json(savedFile);
    } catch (error) {
      console.error('Upload error:', error);
      res.status(500).json({ message: 'Failed to upload file' });
    }
  });

  app.get('/api/files', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const files = await storage.getUserPdfFiles(userId);
      res.json(files);
    } catch (error) {
      console.error('Error fetching files:', error);
      res.status(500).json({ message: 'Failed to fetch files' });
    }
  });

  app.get('/api/files/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const file = await storage.getPdfFile(req.params.id);
      
      if (!file || file.userId !== userId) {
        return res.status(404).json({ message: 'File not found' });
      }

      res.json(file);
    } catch (error) {
      console.error('Error fetching file:', error);
      res.status(500).json({ message: 'Failed to fetch file' });
    }
  });

  app.delete('/api/files/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const file = await storage.getPdfFile(req.params.id);
      
      if (!file || file.userId !== userId) {
        return res.status(404).json({ message: 'File not found' });
      }

      // Delete file from filesystem
      try {
        await fs.unlink(file.filePath);
      } catch (fsError) {
        console.warn('Could not delete file from filesystem:', fsError);
      }

      await storage.deletePdfFile(req.params.id);
      res.json({ message: 'File deleted successfully' });
    } catch (error) {
      console.error('Error deleting file:', error);
      res.status(500).json({ message: 'Failed to delete file' });
    }
  });

  // Processing task routes
  app.post('/api/tasks', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const taskData = { ...req.body, userId };
      const validatedData = insertProcessingTaskSchema.parse(taskData);
      const task = await storage.createProcessingTask(validatedData);
      res.json(task);
    } catch (error) {
      console.error('Error creating task:', error);
      res.status(500).json({ message: 'Failed to create task' });
    }
  });

  app.get('/api/tasks', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const tasks = await storage.getUserProcessingTasks(userId);
      res.json(tasks);
    } catch (error) {
      console.error('Error fetching tasks:', error);
      res.status(500).json({ message: 'Failed to fetch tasks' });
    }
  });

  app.patch('/api/tasks/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const task = await storage.getProcessingTask(req.params.id);
      
      if (!task || task.userId !== userId) {
        return res.status(404).json({ message: 'Task not found' });
      }

      const updatedTask = await storage.updateProcessingTask(req.params.id, req.body);
      res.json(updatedTask);
    } catch (error) {
      console.error('Error updating task:', error);
      res.status(500).json({ message: 'Failed to update task' });
    }
  });

  // Annotation routes
  app.post('/api/annotations', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const annotationData = { ...req.body, userId };
      const validatedData = insertAnnotationSchema.parse(annotationData);
      const annotation = await storage.createAnnotation(validatedData);
      res.json(annotation);
    } catch (error) {
      console.error('Error creating annotation:', error);
      res.status(500).json({ message: 'Failed to create annotation' });
    }
  });

  app.get('/api/files/:fileId/annotations', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const file = await storage.getPdfFile(req.params.fileId);
      
      if (!file || file.userId !== userId) {
        return res.status(404).json({ message: 'File not found' });
      }

      const annotations = await storage.getFileAnnotations(req.params.fileId);
      res.json(annotations);
    } catch (error) {
      console.error('Error fetching annotations:', error);
      res.status(500).json({ message: 'Failed to fetch annotations' });
    }
  });

  app.delete('/api/annotations/:id', isAuthenticated, async (req: any, res) => {
    try {
      await storage.deleteAnnotation(req.params.id);
      res.json({ message: 'Annotation deleted successfully' });
    } catch (error) {
      console.error('Error deleting annotation:', error);
      res.status(500).json({ message: 'Failed to delete annotation' });
    }
  });

  // Stats route
  app.get('/api/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const stats = await storage.getUserStats(userId);
      res.json(stats);
    } catch (error) {
      console.error('Error fetching stats:', error);
      res.status(500).json({ message: 'Failed to fetch stats' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
