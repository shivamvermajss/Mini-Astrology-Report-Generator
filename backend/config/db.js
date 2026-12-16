import dns from 'node:dns';
import { Resolver } from 'node:dns/promises';
import mongoose from 'mongoose';

/**
 * Ensures SRV/TXT lookups work for mongodb+srv:// URIs on routers that drop TXT DNS queries.
 */
async function ensureSrvDns(mongoUri) {
  if (!mongoUri.startsWith('mongodb+srv://')) {
    return;
  }

  let host;
  try {
    host = new URL(mongoUri).hostname;
  } catch {
    return;
  }

  const probe = new Resolver({ timeout: 1500, tries: 1 });
  try {
    await probe.resolveTxt(host);
  } catch {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }
}

/**
 * Connects to MongoDB Atlas using MONGO_URI from environment variables.
 */
export async function connectDB() {
  const mongoUri = process.env.MONGO_URI?.trim();
  if (!mongoUri) {
    throw new Error('MONGO_URI is not configured in environment variables.');
  }

  try {
    await ensureSrvDns(mongoUri);
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
    throw err;
  }
}
