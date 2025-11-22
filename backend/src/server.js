const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./db');
const security = require('./security');
const bonusService = require('./bonus');
require('dotenv').config();

class AdminServer {
    constructor(telegramBot) {
        this.app = express();
        this.bot = telegramBot;
        this.port = process.env.PORT || 3000;
        this.setupMiddleware();
        this.setupRoutes();
    }

    setupMiddleware() {
        // CORS configuration
        this.app.use(cors({
            origin: process.env.NODE_ENV === 'production' 
                ? ['https://yourdomain.com'] // Update with your domain
                : ['http://localhost:3001', 'http://localhost:3000'],
            credentials: true
        }));

        // Body parsing middleware
        this.app.use(express.json({ limit: '10mb' }));
        this.app.use(express.urlencoded({ extended: true }));

        // Static files for React panel (in production)
        if (process.env.NODE_ENV === 'production') {
            this.app.use(express.static(path.join(__dirname, '../panel/build')));
        }

        // Request logging
        this.app.use((req, res, next) => {
            console.log(`${req.method} ${req.path}`);
            next();
        });
    }

    setupRoutes() {
        // Health check endpoint
        this.app.get('/api/health', (req, res) => {
            res.json({ 
                status: 'ok', 
                timestamp: new Date().toISOString(),
                version: '1.0.0'
            });
        });

        // Authentication endpoint
        this.app.post('/api/auth/login', async (req, res) => {
            try {
                const { username, password } = req.body;

                if (!username || !password) {
                    return res.status(400).json({ 
                        error: 'Username and password are required' 
                    });
                }

                const isValid = security.validateAdminCredentials(username, password);
                
                if (!isValid) {
                    return res.status(401).json({ 
                        error: 'Invalid credentials' 
                    });
                }

                const token = security.createAuthToken(username);
                
                res.json({
                    success: true,
                    token,
                    user: { username }
                });

            } catch (error) {
                console.error('Login error:', error.message);
                res.status(500).json({ error: 'Internal server error' });
            }
        });

        // Authentication middleware
        const authenticateToken = (req, res, next) => {
            const authHeader = req.headers['authorization'];
            const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

            if (!token) {
                return res.status(401).json({ error: 'Access token required' });
            }

            const decoded = security.verifyAuthToken(token);
            if (!decoded) {
                return res.status(403).json({ error: 'Invalid or expired token' });
            }

            req.user = decoded;
            next();
        };

        // Get dashboard statistics
        this.app.get('/api/stats', authenticateToken, async (req, res) => {
            try {
                const users = await db.getAllUsers();
                const bonusStats = await bonusService.getBonusStats();
                
                const stats = {
                    totalUsers: users.length,
                    newUsersToday: users.filter(user => {
                        const today = new Date();
                        const userDate = new Date(user.created_at);
                        return userDate.toDateString() === today.toDateString();
                    }).length,
                    newUsersThisWeek: users.filter(user => {
                        const weekAgo = new Date();
                        weekAgo.setDate(weekAgo.getDate() - 7);
                        return new Date(user.created_at) >= weekAgo;
                    }).length,
                    ...bonusStats
                };

                res.json(stats);

            } catch (error) {
                console.error('Stats error:', error.message);
                res.status(500).json({ error: 'Failed to get statistics' });
            }
        });

        // Get users list
        this.app.get('/api/users', authenticateToken, async (req, res) => {
            try {
                const page = parseInt(req.query.page) || 1;
                const limit = parseInt(req.query.limit) || 50;
                const offset = (page - 1) * limit;

                const users = await db.getAllUsers();
                
                // Simple pagination (in production, implement at DB level)
                const paginatedUsers = users.slice(offset, offset + limit);
                
                // Remove sensitive data
                const safeUsers = paginatedUsers.map(user => ({
                    id: user.id,
                    telegram_id: user.telegram_id,
                    username: user.username,
                    first_name: user.first_name,
                    last_name: user.last_name,
                    created_at: user.created_at,
                    // Don't send phone_hash or phone_raw
                }));

                res.json({
                    users: safeUsers,
                    pagination: {
                        page,
                        limit,
                        total: users.length,
                        totalPages: Math.ceil(users.length / limit)
                    }
                });

            } catch (error) {
                console.error('Users list error:', error.message);
                res.status(500).json({ error: 'Failed to get users' });
            }
        });

        // Broadcast message endpoint
        this.app.post('/api/broadcast', authenticateToken, async (req, res) => {
            try {
                const { message, userIds } = req.body;

                if (!message || message.trim().length === 0) {
                    return res.status(400).json({ 
                        error: 'Message content is required' 
                    });
                }

                if (message.length > 4096) {
                    return res.status(400).json({ 
                        error: 'Message too long (max 4096 characters)' 
                    });
                }

                console.log(`Broadcast request from ${req.user.username}: ${message.length} chars to ${userIds ? userIds.length : 'all'} users`);

                // Check if bot is available
                if (!this.bot) {
                    console.error('Broadcast failed: Bot not connected to server');
                    return res.status(500).json({ 
                        error: 'Bot not available. Please wait for bot to initialize or check bot connection.' 
                    });
                }

                // Start broadcast (non-blocking)
                const broadcastPromise = this.bot.sendBroadcastMessage(message, userIds);
                
                // Return immediately
                res.json({
                    success: true,
                    message: 'Broadcast started',
                    timestamp: new Date().toISOString()
                });

                // Handle broadcast completion in background
                broadcastPromise
                    .then(result => {
                        console.log('Broadcast completed:', result);
                    })
                    .catch(error => {
                        console.error('Broadcast failed:', error.message);
                    });

            } catch (error) {
                console.error('Broadcast error:', error.message);
                res.status(500).json({ error: 'Failed to start broadcast' });
            }
        });

        // Test message endpoint (send to single user)
        this.app.post('/api/test-message', authenticateToken, async (req, res) => {
            try {
                const { message, telegramId } = req.body;

                if (!message || !telegramId) {
                    return res.status(400).json({ 
                        error: 'Message and telegramId are required' 
                    });
                }

                await this.bot.getInstance().telegram.sendMessage(telegramId, message, {
                    parse_mode: 'HTML'
                });

                res.json({
                    success: true,
                    message: 'Test message sent'
                });

            } catch (error) {
                console.error('Test message error:', error.message);
                res.status(500).json({ error: 'Failed to send test message' });
            }
        });

        // Serve React app (in production)
        if (process.env.NODE_ENV === 'production') {
            this.app.get('*', (req, res) => {
                res.sendFile(path.join(__dirname, '../panel/build', 'index.html'));
            });
        }

        // 404 handler
        this.app.use('*', (req, res) => {
            res.status(404).json({ error: 'Endpoint not found' });
        });

        // Global error handler
        this.app.use((error, req, res, next) => {
            console.error('Express error:', error.message);
            res.status(500).json({ error: 'Internal server error' });
        });
    }

    async start() {
        try {
            this.server = this.app.listen(this.port, () => {
                console.log('Admin server running on port', this.port);
                console.log('Admin panel: http://localhost:' + this.port);
                console.log('API health: http://localhost:' + this.port + '/api/health');
            });
        } catch (error) {
            console.error('Failed to start server:', error.message);
            throw error;
        }
    }

    stop() {
        if (this.server) {
            console.log('Stopping admin server...');
            this.server.close(() => {
                console.log('Admin server stopped');
            });
        }
    }
}

module.exports = AdminServer;
