import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Document types (Boarding Pass, Booking Confirmation, Payment Method)
export const documentTypes = pgTable("document_types", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  slug: varchar("slug", { length: 50 }).notNull().unique(), // boardingPass, bookingConfirmation, paymentMethod
  label: text("label").notNull(), // Display name
  solicitar: text("solicitar").notNull(), // What to request for this document type
});

export const insertDocumentTypeSchema = createInsertSchema(documentTypes).omit({
  id: true,
});

export type InsertDocumentType = z.infer<typeof insertDocumentTypeSchema>;
export type DocumentType = typeof documentTypes.$inferSelect;

// Wrong document options (what clients send incorrectly)
export const wrongDocumentOptions = pgTable("wrong_document_options", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  documentTypeId: varchar("document_type_id")
    .notNull()
    .references(() => documentTypes.id, { onDelete: "cascade" }),
  receivedText: text("received_text").notNull(), // What was received (SE RECIBE)
  label: text("label").notNull(), // Display label for dropdown
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertWrongDocumentOptionSchema = createInsertSchema(wrongDocumentOptions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertWrongDocumentOption = z.infer<typeof insertWrongDocumentOptionSchema>;
export type WrongDocumentOption = typeof wrongDocumentOptions.$inferSelect;

// Admin credentials (single password for supervisor)
export const adminCredentials = pgTable("admin_credentials", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertAdminCredentialSchema = createInsertSchema(adminCredentials).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertAdminCredential = z.infer<typeof insertAdminCredentialSchema>;
export type AdminCredential = typeof adminCredentials.$inferSelect;
