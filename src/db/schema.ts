import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";

// Localized names for a product, keyed by language code
export type LocalizedNames = {
  en: string;
  hi: string;
  kn: string;
  ta: string;
  te: string;
};

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(), // canonical English name
  names: jsonb("names").$type<LocalizedNames>().notNull(),
  aliases: jsonb("aliases").$type<string[]>().notNull().default([]),
  stock: integer("stock").notNull().default(0),
  unit: text("unit").notNull().default("pc"), // kg | g | L | ml | pkt | pc | dozen
  price: integer("price").notNull().default(0), // rupees per unit
  threshold: integer("threshold").notNull().default(5), // low-stock alert level
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(), // 'sale' | 'credit' | 'payment'
  productName: text("product_name"),
  quantity: integer("quantity"),
  unit: text("unit"),
  amount: integer("amount").notNull(), // rupees
  customerName: text("customer_name"),
  note: text("note"),
  lang: text("lang"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const reminders = pgTable("reminders", {
  id: serial("id").primaryKey(),
  text: text("text").notNull(),
  dueAt: timestamp("due_at").notNull(),
  done: boolean("done").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
