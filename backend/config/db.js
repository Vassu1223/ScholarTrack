/**
 * ==========================================================================
 * ScholarTrack / ScholarSathi - MongoDB Database Configuration
 * Connects to MongoDB Atlas (or local MongoDB) via Mongoose.
 *
 * Honesty Rule:
 * - Never fakes a database connection if MongoDB is unreachable.
 * - Tracks exact connection status so /api/health and DB-guarded routes
 *   can respond accurately (HTTP 503 when disconnected).
 * ==========================================================================
 */

const mongoose = require('mongoose');

let memoryServerInstance = null;

// Tracks truthful runtime connection metadata
const dbState = {
  connected: false,
  mode: 'disconnected', // 'atlas' | 'local' | 'in-memory' | 'disconnected'
  host: null,
  dbName: null,
  lastError: null
};

/**
 * Determine human-readable DB mode from connection string
 */
function detectMode(uri) {
  if (!uri) return 'disconnected';
  if (uri.startsWith('mongodb+srv://') || uri.includes('mongodb.net')) return 'atlas';
  return 'local';
}

/**
 * Connect to MongoDB using process.env.MONGODB_URI.
 * Returns { connected, mode, host, dbName, lastError }.
 */
async function connectDB(overrideUri = null) {
  const uri = overrideUri || process.env.MONGODB_URI;
  const allowInMemory = process.env.ALLOW_IN_MEMORY_FALLBACK === 'true';

  mongoose.set('strictQuery', true);

  // Clean up event listeners before re-attaching
  mongoose.connection.removeAllListeners('connected');
  mongoose.connection.removeAllListeners('disconnected');
  mongoose.connection.removeAllListeners('error');

  mongoose.connection.on('connected', () => {
    dbState.connected = true;
    dbState.host = mongoose.connection.host;
    dbState.dbName = mongoose.connection.name;
    dbState.lastError = null;
  });

  mongoose.connection.on('disconnected', () => {
    dbState.connected = false;
    dbState.mode = 'disconnected';
  });

  mongoose.connection.on('error', (err) => {
    dbState.connected = false;
    dbState.lastError = err.message;
    console.error('[MongoDB] Connection error:', err.message);
  });

  if (uri) {
    try {
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 7000
      });
      dbState.connected = true;
      dbState.mode = detectMode(uri);
      dbState.host = mongoose.connection.host;
      dbState.dbName = mongoose.connection.name;
      dbState.lastError = null;
      console.log(`[MongoDB] Connected (${dbState.mode}) -> ${dbState.host}/${dbState.dbName}`);
      return { ...dbState };
    } catch (err) {
      dbState.connected = false;
      dbState.mode = 'disconnected';
      dbState.lastError = err.message;
      console.error(`[MongoDB] Failed to connect to configured URI: ${err.message}`);
    }
  } else {
    dbState.lastError = 'MONGODB_URI is not set in environment variables.';
    console.error('[MongoDB] MONGODB_URI is not set.');
  }

  // Optional explicit fallback ONLY when ALLOW_IN_MEMORY_FALLBACK=true
  if (allowInMemory) {
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      memoryServerInstance = await MongoMemoryServer.create();
      const memUri = memoryServerInstance.getUri();
      await mongoose.connect(memUri);
      dbState.connected = true;
      dbState.mode = 'in-memory';
      dbState.host = 'in-memory-mongodb';
      dbState.dbName = mongoose.connection.name;
      dbState.lastError = null;
      console.warn('[MongoDB] WARNING: Connected to temporary IN-MEMORY MongoDB (data resets on restart).');
      return { ...dbState };
    } catch (memErr) {
      dbState.lastError = memErr.message;
      console.error('[MongoDB] In-memory fallback failed:', memErr.message);
    }
  }

  return { ...dbState };
}

/**
 * Gracefully close MongoDB connection (and stop in-memory server if active)
 */
async function disconnectDB() {
  try {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  } catch (err) {
    console.error('[MongoDB] Error disconnecting:', err.message);
  }
  if (memoryServerInstance) {
    await memoryServerInstance.stop();
    memoryServerInstance = null;
  }
  dbState.connected = false;
  dbState.mode = 'disconnected';
}

function getDBStatus() {
  const ready = mongoose.connection.readyState === 1;
  return {
    connected: ready,
    readyState: mongoose.connection.readyState,
    mode: ready ? dbState.mode : 'disconnected',
    host: ready ? dbState.host : null,
    dbName: ready ? dbState.dbName : null,
    lastError: ready ? null : dbState.lastError
  };
}

module.exports = {
  connectDB,
  disconnectDB,
  getDBStatus
};
