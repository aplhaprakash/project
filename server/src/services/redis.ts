import Redis from 'ioredis';
import dotenv from 'dotenv';

dotenv.config();

class RedisService {
  private client: Redis;
  private isConnected: boolean = false;

  constructor() {
    this.client = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      retryDelayOnFailover: 100,
      enableReadyCheck: false,
      maxRetriesPerRequest: null,
    });

    this.client.on('connect', () => {
      console.log('✅ Redis connected successfully');
      this.isConnected = true;
    });

    this.client.on('error', (error) => {
      console.error('❌ Redis connection error:', error);
      this.isConnected = false;
    });

    this.client.on('close', () => {
      console.log('🔌 Redis connection closed');
      this.isConnected = false;
    });
  }

  // OTP Management
  async storeOTP(key: string, otp: string, expirationSeconds: number = 600): Promise<void> {
    try {
      await this.client.setex(key, expirationSeconds, otp);
      console.log(`✅ OTP stored with key: ${key}`);
    } catch (error) {
      console.error('❌ Failed to store OTP:', error);
      throw error;
    }
  }

  async getOTP(key: string): Promise<string | null> {
    try {
      return await this.client.get(key);
    } catch (error) {
      console.error('❌ Failed to get OTP:', error);
      throw error;
    }
  }

  async deleteOTP(key: string): Promise<void> {
    try {
      await this.client.del(key);
      console.log(`✅ OTP deleted with key: ${key}`);
    } catch (error) {
      console.error('❌ Failed to delete OTP:', error);
      throw error;
    }
  }

  // Session Management
  async storeSession(sessionId: string, sessionData: object, expirationSeconds: number = 86400): Promise<void> {
    try {
      await this.client.setex(sessionId, expirationSeconds, JSON.stringify(sessionData));
      console.log(`✅ Session stored with ID: ${sessionId}`);
    } catch (error) {
      console.error('❌ Failed to store session:', error);
      throw error;
    }
  }

  async getSession(sessionId: string): Promise<object | null> {
    try {
      const sessionData = await this.client.get(sessionId);
      return sessionData ? JSON.parse(sessionData) : null;
    } catch (error) {
      console.error('❌ Failed to get session:', error);
      throw error;
    }
  }

  async deleteSession(sessionId: string): Promise<void> {
    try {
      await this.client.del(sessionId);
      console.log(`✅ Session deleted with ID: ${sessionId}`);
    } catch (error) {
      console.error('❌ Failed to delete session:', error);
      throw error;
    }
  }

  // Rate Limiting
  async incrementRateLimit(key: string, windowSeconds: number = 900): Promise<number> {
    try {
      const multi = this.client.multi();
      multi.incr(key);
      multi.expire(key, windowSeconds);
      const results = await multi.exec();
      
      return results?.[0]?.[1] as number || 0;
    } catch (error) {
      console.error('❌ Failed to increment rate limit:', error);
      throw error;
    }
  }

  async getRateLimit(key: string): Promise<number> {
    try {
      const count = await this.client.get(key);
      return count ? parseInt(count) : 0;
    } catch (error) {
      console.error('❌ Failed to get rate limit:', error);
      throw error;
    }
  }

  // Cache Management
  async setCache(key: string, value: any, expirationSeconds: number = 3600): Promise<void> {
    try {
      const serializedValue = typeof value === 'string' ? value : JSON.stringify(value);
      await this.client.setex(key, expirationSeconds, serializedValue);
    } catch (error) {
      console.error('❌ Failed to set cache:', error);
      throw error;
    }
  }

  async getCache(key: string): Promise<any> {
    try {
      const value = await this.client.get(key);
      if (!value) return null;
      
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    } catch (error) {
      console.error('❌ Failed to get cache:', error);
      throw error;
    }
  }

  async deleteCache(key: string): Promise<void> {
    try {
      await this.client.del(key);
    } catch (error) {
      console.error('❌ Failed to delete cache:', error);
      throw error;
    }
  }

  async clearCachePattern(pattern: string): Promise<void> {
    try {
      const keys = await this.client.keys(pattern);
      if (keys.length > 0) {
        await this.client.del(...keys);
        console.log(`✅ Cleared ${keys.length} cache entries matching pattern: ${pattern}`);
      }
    } catch (error) {
      console.error('❌ Failed to clear cache pattern:', error);
      throw error;
    }
  }

  // Pub/Sub for real-time features
  async publish(channel: string, message: any): Promise<void> {
    try {
      const serializedMessage = typeof message === 'string' ? message : JSON.stringify(message);
      await this.client.publish(channel, serializedMessage);
    } catch (error) {
      console.error('❌ Failed to publish message:', error);
      throw error;
    }
  }

  subscribe(channel: string, callback: (message: any) => void): void {
    const subscriber = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
    });

    subscriber.subscribe(channel);
    subscriber.on('message', (receivedChannel, message) => {
      if (receivedChannel === channel) {
        try {
          const parsedMessage = JSON.parse(message);
          callback(parsedMessage);
        } catch {
          callback(message);
        }
      }
    });
  }

  // Health Check
  async ping(): Promise<boolean> {
    try {
      const result = await this.client.ping();
      return result === 'PONG';
    } catch (error) {
      console.error('❌ Redis ping failed:', error);
      return false;
    }
  }

  // Connection status
  isRedisConnected(): boolean {
    return this.isConnected;
  }

  // Graceful shutdown
  async disconnect(): Promise<void> {
    try {
      await this.client.quit();
      console.log('✅ Redis connection closed gracefully');
    } catch (error) {
      console.error('❌ Error closing Redis connection:', error);
    }
  }
}

const redisService = new RedisService();

export const connectRedis = async (): Promise<void> => {
  // Connection is handled in constructor
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('Redis connection timeout'));
    }, 10000);

    const checkConnection = () => {
      if (redisService.isRedisConnected()) {
        clearTimeout(timeout);
        resolve();
      } else {
        setTimeout(checkConnection, 100);
      }
    };

    checkConnection();
  });
};

export default redisService;