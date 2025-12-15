import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import session from "express-session";
import ConnectPgSimple from "connect-pg-simple";
import { Pool } from "@neondatabase/serverless";
import bcrypt from "bcrypt";
import { storage } from "./storage";
import { insertWrongDocumentOptionSchema } from "@shared/schema";
import { z } from "zod";

const PgSession = ConnectPgSimple(session);

// Extend session data type
declare module "express-session" {
  interface SessionData {
    isAdmin: boolean;
  }
}

// Auth middleware
function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (req.session.isAdmin) {
    next();
  } else {
    res.status(401).json({ error: "Unauthorized" });
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Session configuration
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  
  app.use(
    session({
      store: new PgSession({
        pool,
        createTableIfMissing: true,
      }),
      secret: process.env.SESSION_SECRET || "default-secret-change-me",
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
      },
    })
  );

  // Public API: Get document types only
  app.get("/api/document-types", async (req, res) => {
    try {
      const documentTypes = await storage.getDocumentTypes();
      res.json(documentTypes);
    } catch (error) {
      console.error("Error fetching document types:", error);
      res.status(500).json({ error: "Failed to fetch document types" });
    }
  });

  // Public API: Get document options
  app.get("/api/document-options", async (req, res) => {
    try {
      const typeSlug = req.query.type as string | undefined;
      
      if (typeSlug) {
        const docType = await storage.getDocumentTypeBySlug(typeSlug);
        if (!docType) {
          return res.status(404).json({ error: "Document type not found" });
        }
        const options = await storage.getWrongDocumentOptions(docType.id);
        return res.json({ documentType: docType, options });
      }
      
      // Return all options grouped by document type (optimized)
      const documentTypes = await storage.getDocumentTypes();
      
      // Fetch options for each type in parallel
      const grouped = await Promise.all(
        documentTypes.map(async (docType) => ({
          documentType: docType,
          options: await storage.getWrongDocumentOptions(docType.id),
        }))
      );
      
      res.json(grouped);
    } catch (error) {
      console.error("Error fetching document options:", error);
      res.status(500).json({ error: "Failed to fetch document options" });
    }
  });

  // Admin: Login
  app.post("/api/admin/login", async (req, res) => {
    try {
      const { password } = req.body;
      
      if (!password) {
        return res.status(400).json({ error: "Password required" });
      }

      const adminCred = await storage.getAdminCredential();
      
      if (!adminCred) {
        return res.status(500).json({ error: "Admin credential not configured" });
      }

      const isValid = await bcrypt.compare(password, adminCred.passwordHash);
      
      if (!isValid) {
        return res.status(401).json({ error: "Invalid password" });
      }

      req.session.isAdmin = true;
      res.json({ success: true });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Login failed" });
    }
  });

  // Admin: Logout
  app.post("/api/admin/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ error: "Logout failed" });
      }
      res.json({ success: true });
    });
  });

  // Admin: Check session
  app.get("/api/admin/session", (req, res) => {
    res.json({ isAdmin: req.session.isAdmin || false });
  });

  // Admin: Get all document options (with details)
  app.get("/api/admin/document-options", requireAuth, async (req, res) => {
    try {
      const documentTypes = await storage.getDocumentTypes();
      const allOptions = await storage.getWrongDocumentOptions();
      
      const optionsWithType = allOptions.map((option) => {
        const docType = documentTypes.find((dt) => dt.id === option.documentTypeId);
        return {
          ...option,
          documentType: docType,
        };
      });
      
      res.json(optionsWithType);
    } catch (error) {
      console.error("Error fetching admin options:", error);
      res.status(500).json({ error: "Failed to fetch options" });
    }
  });

  // Admin: Create document option
  app.post("/api/admin/document-options", requireAuth, async (req, res) => {
    try {
      const validated = insertWrongDocumentOptionSchema.parse(req.body);
      const option = await storage.createWrongDocumentOption(validated);
      res.status(201).json(option);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Validation error", details: error.errors });
      }
      console.error("Error creating option:", error);
      res.status(500).json({ error: "Failed to create option" });
    }
  });

  // Admin: Update document option
  app.patch("/api/admin/document-options/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const validated = insertWrongDocumentOptionSchema.partial().parse(req.body);
      const option = await storage.updateWrongDocumentOption(id, validated);
      
      if (!option) {
        return res.status(404).json({ error: "Option not found" });
      }
      
      res.json(option);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Validation error", details: error.errors });
      }
      console.error("Error updating option:", error);
      res.status(500).json({ error: "Failed to update option" });
    }
  });

  // Admin: Delete document option
  app.delete("/api/admin/document-options/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteWrongDocumentOption(id);
      
      if (!success) {
        return res.status(404).json({ error: "Option not found" });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting option:", error);
      res.status(500).json({ error: "Failed to delete option" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
