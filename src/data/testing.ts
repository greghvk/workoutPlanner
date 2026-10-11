import { db } from './db'

/** Gives each test an empty database. */
export async function resetDatabase() {
  await db.delete()
  await db.open()
}
