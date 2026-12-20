import mongoose from 'mongoose';

let memoryServer;

/**
 * Connects to MONGO_URI_TEST if set (e.g. a local MongoDB), otherwise starts
 * an in-memory MongoDB with mongodb-memory-server (downloads mongod on first run).
 */
export async function startTestDB() {
  let uri = process.env.MONGO_URI_TEST;
  if (!uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri('apptrack_test');
  }
  await mongoose.connect(uri);
  await mongoose.connection.db.dropDatabase();
  await mongoose.connection.syncIndexes();
}

export async function clearTestDB() {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

export async function stopTestDB() {
  await mongoose.connection.db.dropDatabase();
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
}
