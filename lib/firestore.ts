import { Firestore } from '@google-cloud/firestore'

let db: Firestore | null = null

/**
 * Lazily created Firestore client. On Cloud Run it authenticates as the
 * service's runtime service account; locally it uses Application Default
 * Credentials (`gcloud auth application-default login`).
 */
export function getDb(): Firestore {
  if (!db) {
    db = new Firestore({
      projectId: process.env.GCP_PROJECT_ID || undefined,
      ignoreUndefinedProperties: true,
    })
  }
  return db
}

export const CONTACT_COLLECTION = 'contactSubmissions'
