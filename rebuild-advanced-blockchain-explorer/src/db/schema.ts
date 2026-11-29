import {
  pgTable,
  uuid,
  varchar,
  jsonb,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import type { Snapshot } from "@/lib/lab";

export const experiments = pgTable(
  "tokenlab_experiments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    owner: uuid("owner").notNull(),
    name: varchar("name", { length: 100 }).notNull(),
    snapshot: jsonb("snapshot").$type<Snapshot>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("tokenlab_experiments_owner_idx").on(t.owner, t.createdAt)],
);
