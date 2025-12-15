import { drizzle } from "drizzle-orm/neon-serverless";
import { neonConfig, Pool } from "@neondatabase/serverless";
import { eq } from "drizzle-orm";
import * as schema from "@shared/schema";
import type {
  DocumentType,
  InsertDocumentType,
  WrongDocumentOption,
  InsertWrongDocumentOption,
  AdminCredential,
  InsertAdminCredential,
} from "@shared/schema";
import ws from "ws";

neonConfig.webSocketConstructor = ws;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema });

export interface IStorage {
  // Document Types
  getDocumentTypes(): Promise<DocumentType[]>;
  getDocumentTypeBySlug(slug: string): Promise<DocumentType | undefined>;
  
  // Wrong Document Options
  getWrongDocumentOptions(documentTypeId?: string): Promise<WrongDocumentOption[]>;
  getWrongDocumentOptionById(id: string): Promise<WrongDocumentOption | undefined>;
  createWrongDocumentOption(option: InsertWrongDocumentOption): Promise<WrongDocumentOption>;
  updateWrongDocumentOption(id: string, option: Partial<InsertWrongDocumentOption>): Promise<WrongDocumentOption | undefined>;
  deleteWrongDocumentOption(id: string): Promise<boolean>;
  
  // Admin Credentials
  getAdminCredential(): Promise<AdminCredential | undefined>;
  createAdminCredential(credential: InsertAdminCredential): Promise<AdminCredential>;
  updateAdminPassword(passwordHash: string): Promise<void>;
}

export class DbStorage implements IStorage {
  // Document Types
  async getDocumentTypes(): Promise<DocumentType[]> {
    return await db.select().from(schema.documentTypes);
  }

  async getDocumentTypeBySlug(slug: string): Promise<DocumentType | undefined> {
    const results = await db
      .select()
      .from(schema.documentTypes)
      .where(eq(schema.documentTypes.slug, slug))
      .limit(1);
    return results[0];
  }

  // Wrong Document Options
  async getWrongDocumentOptions(documentTypeId?: string): Promise<WrongDocumentOption[]> {
    if (documentTypeId) {
      return await db
        .select()
        .from(schema.wrongDocumentOptions)
        .where(eq(schema.wrongDocumentOptions.documentTypeId, documentTypeId));
    }
    return await db.select().from(schema.wrongDocumentOptions);
  }

  async getWrongDocumentOptionById(id: string): Promise<WrongDocumentOption | undefined> {
    const results = await db
      .select()
      .from(schema.wrongDocumentOptions)
      .where(eq(schema.wrongDocumentOptions.id, id))
      .limit(1);
    return results[0];
  }

  async createWrongDocumentOption(option: InsertWrongDocumentOption): Promise<WrongDocumentOption> {
    const results = await db
      .insert(schema.wrongDocumentOptions)
      .values(option)
      .returning();
    return results[0];
  }

  async updateWrongDocumentOption(
    id: string,
    option: Partial<InsertWrongDocumentOption>
  ): Promise<WrongDocumentOption | undefined> {
    const results = await db
      .update(schema.wrongDocumentOptions)
      .set({ ...option, updatedAt: new Date() })
      .where(eq(schema.wrongDocumentOptions.id, id))
      .returning();
    return results[0];
  }

  async deleteWrongDocumentOption(id: string): Promise<boolean> {
    const results = await db
      .delete(schema.wrongDocumentOptions)
      .where(eq(schema.wrongDocumentOptions.id, id))
      .returning();
    return results.length > 0;
  }

  // Admin Credentials
  async getAdminCredential(): Promise<AdminCredential | undefined> {
    const results = await db.select().from(schema.adminCredentials).limit(1);
    return results[0];
  }

  async createAdminCredential(credential: InsertAdminCredential): Promise<AdminCredential> {
    const results = await db
      .insert(schema.adminCredentials)
      .values(credential)
      .returning();
    return results[0];
  }

  async updateAdminPassword(passwordHash: string): Promise<void> {
    const credential = await this.getAdminCredential();
    if (credential) {
      await db
        .update(schema.adminCredentials)
        .set({ passwordHash, updatedAt: new Date() })
        .where(eq(schema.adminCredentials.id, credential.id));
    }
  }
}

export const storage = new DbStorage();
