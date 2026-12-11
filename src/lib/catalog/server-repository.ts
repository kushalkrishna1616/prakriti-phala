import "server-only";
import { MongoCatalogRepository } from "./mongo-repository";
import { getCatalogRepository } from "./repository";
import type { CatalogRepository } from "./types";

const mongoCatalogRepository = new MongoCatalogRepository();

/**
 * Returns the MongoDB-backed catalog repository whenever MONGODB_URI is
 * configured, gracefully falling back to the preview dataset only if the URI
 * has not been configured yet.
 */
export function getServerCatalogRepository(): CatalogRepository {
  if (process.env.NODE_ENV === "production") {
    return mongoCatalogRepository;
  }

  const uri = process.env.MONGODB_URI?.trim();
  if (
    uri &&
    !uri.includes("<db_username>") &&
    !uri.includes("<db_password>")
  ) {
    return mongoCatalogRepository;
  }
  return getCatalogRepository();
}
