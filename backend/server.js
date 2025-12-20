import dotenv from 'dotenv';
// Load environment variables FIRST before any other imports
dotenv.config();

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';
import connectDB from './config/database.js';
import redisClient from './config/redis.js';
import blockchainService from './services/blockchainService.js';
import landRegistryBlockchain from './services/landRegistryBlockchainService.js';
import authRoutes from './routes/authRoutes.js';
import complaintRoutes from './routes/complaintRoutes.js';
import departmentRoutes from './routes/departmentRoutes.js';
import roleRoutes from './routes/roleRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import userRoutes from './routes/userRoutes.js';
import landRoutes from './routes/landRoutes.js';
import exotelRoutes from './routes/exotelRoutes.js';  // Exotel SMS + IVR

// ES Module dirname fix
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 5000;

// Security Middleware - Configure helmet to allow blob URLs for document previews
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      imgSrc: ["'self'", "data:", "blob:", "https:", "http:"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
      connectSrc: ["'self'", "https:", "wss:", "http://localhost:*", "http://127.0.0.1:*"],
      mediaSrc: ["'self'", "blob:"],
      objectSrc: ["'none'"],
      frameSrc: ["'self'"],
      workerSrc: ["'self'", "blob:"],
    },
  },
  crossOriginEmbedderPolicy: false,
}));

// CORS Configuration - Allow Web, Mobile, and Development
const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin) return callback(null, true);
    
    const allowedOrigins = process.env.NODE_ENV === 'production'
      ? [
          'https://citysamadhan.in',
          'https://www.citysamadhan.in',
          'https://api.citysamadhan.in',
          'https://city-samadhan.vercel.app',
          'https://city-samadhan-backend.vercel.app',
          /\.vercel\.app$/,
          /\.railway\.app$/,
          /\.up\.railway\.app$/
        ]
      : [
          'http://localhost:3000',
          'http://localhost:5173',
          'http://localhost:5174',
          'http://127.0.0.1:5173',
          'http://127.0.0.1:5174',
          // Allow any local network IP for mobile development
          /^http:\/\/192\.168\.\d+\.\d+:\d+$/,
          /^http:\/\/172\.\d+\.\d+\.\d+:\d+$/,
          /^http:\/\/10\.\d+\.\d+\.\d+:\d+$/
        ];
    
    // Check if origin is in allowed list or matches pattern
    const isAllowed = allowedOrigins.some(allowed => {
      if (allowed instanceof RegExp) return allowed.test(origin);
      return allowed === origin;
    });
    
    if (isAllowed) {
      callback(null, true);
    } else {
      console.warn(`⚠️ CORS blocked origin: ${origin}`);
      callback(null, true); // Allow anyway in development for debugging
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
};
app.use(cors(corsOptions));

// Body Parser Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health Check Route
app.get('/health', async (req, res) => {
  const blockchainStats = await blockchainService.getBlockchainStats();
  
  res.json({ 
    status: 'OK', 
    message: 'CitySamadhan API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    blockchain: blockchainStats || { enabled: false }
  });
});

// API Routes (will be added)
app.get('/api', (req, res) => {
  res.json({
    message: 'CitySamadhan API v1.0',
    documentation: '/api/docs'
  });
});

// Mount routes
app.use('/api/auth', authRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/roles', roleRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/users', userRoutes);
app.use('/api/land', landRoutes);
app.use('/api/ivr', exotelRoutes);  // Exotel IVR + SMS

// Serve Frontend Static Files (for Railway/Production)
if (process.env.NODE_ENV === 'production') {
  const frontendDistPath = path.join(__dirname, '../frontend/dist');
  app.use(express.static(frontendDistPath));
  
  // Handle React Router - serve index.html for all non-API routes
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path === '/health') {
      return next();
    }
    res.sendFile(path.join(frontendDistPath, 'index.html'));
  });
}

// 404 Handler (only for API routes in production)
app.use((req, res) => {
  res.status(404).json({ 
    success: false,
    message: 'Route not found' 
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// Start Server
const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDB();
    console.log('✅ MongoDB Connected');

    // Connect to Redis (optional - won't fail startup)
    try {
      await redisClient.connect();
      await redisClient.ping();
      console.log('✅ Redis Connected');
    } catch (redisError) {
      console.warn('⚠️ Redis not available (optional - app will continue):', redisError.message);
    }

    // Initialize Blockchain (optional - won't fail startup)
    try {
      const blockchainInitialized = await blockchainService.initialize();
      if (blockchainInitialized) {
        console.log('✅ Blockchain Service Connected');
        const stats = await blockchainService.getBlockchainStats();
        console.log(`📊 Blockchain Stats: ${stats.totalComplaints} complaints, ${stats.totalAudits} audits on block ${stats.blockNumber}`);
      } else {
        console.warn('⚠️ Blockchain not configured (complaints will not be anchored on-chain)');
      }
    } catch (blockchainError) {
      console.warn('⚠️ Blockchain initialization failed (optional):', blockchainError.message);
    }

    // Initialize Land Registry Blockchain (optional - won't fail startup)
    try {
      const landBlockchainInitialized = await landRegistryBlockchain.initialize();
      if (landBlockchainInitialized) {
        console.log('✅ Land Registry Blockchain Service Connected');
      } else {
        console.warn('⚠️ Land Registry Blockchain not configured (properties will not be anchored on-chain)');
      }
    } catch (landBlockchainError) {
      console.warn('⚠️ Land Registry Blockchain initialization failed (optional):', landBlockchainError.message);
    }

    // Start listening
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📍 Environment: ${process.env.NODE_ENV}`);
      console.log(`🔗 API URL: http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Server startup failed:', error);
    process.exit(1);
  }
};

startServer();

export default app;
