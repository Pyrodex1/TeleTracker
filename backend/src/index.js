#!/usr/bin/env node

const TelegramBot = require('./bot');
const AdminServer = require('./server');
require('dotenv').config();

class Application {
    constructor() {
        this.bot = null;
        this.server = null;
    }

    async start() {
        try {
            console.log('Starting Marketing Attribution Bot System...');
            console.log('Environment:', process.env.NODE_ENV || 'development');

            // Validate environment variables
            this.validateEnvironment();

            // Initialize Admin Server first
            console.log('Initializing Admin Server...');
            try {
                this.server = new AdminServer(null);
                await this.server.start();
                console.log('Admin Server started');
            } catch (serverError) {
                console.error('Error starting AdminServer:', serverError.message);
                console.error('Stack:', serverError.stack);
                throw serverError;
            }

            // Initialize Telegram Bot
            console.log('Initializing Telegram Bot...');
            try {
                this.bot = new TelegramBot();
                
                // Launch bot in background (non-blocking)
                this.bot.launch()
                    .then(() => {
                        console.log('Telegram bot started');
                        this.server.bot = this.bot;
                        console.log('Bot connected to server');
                    })
                    .catch(botError => {
                        console.warn('Telegram bot failed to start:', botError.message);
                        console.warn('Broadcast functionality disabled');
                    });

                // Fallback connection after delay
                setTimeout(() => {
                    if (!this.server.bot) {
                        this.server.bot = this.bot;
                        console.log('Bot connected to server (fallback)');
                    }
                }, 5000);
                
            } catch (botError) {
                console.warn('Error creating Telegram bot (panel will still work):', botError.message);
            }

            console.log('System started successfully');

        } catch (error) {
            console.error('Failed to start application:', error.message);
            console.error(error.stack);
            process.exit(1);
        }
    }

    validateEnvironment() {
        const requiredVars = [
            'TELEGRAM_BOT_TOKEN',
            'META_ACCESS_TOKEN',
            'META_PIXEL_ID',
            'ADMIN_USER',
            'ADMIN_PASS'
        ];

        const missingVars = requiredVars.filter(varName => !process.env[varName]);

        if (missingVars.length > 0) {
            console.error('Missing required environment variable:', missingVars[0]);
            missingVars.forEach(varName => {
                console.error(`   - ${varName}`);
            });
            console.error('\n Please check your .env file and add the missing variables.');
            process.exit(1);
        }

        // Warn about optional but recommended variables
        const optionalVars = [
            'META_TEST_EVENT_CODE',
            'DB_PATH',
            'MESSAGE_DELAY'
        ];

        const missingOptional = optionalVars.filter(varName => !process.env[varName]);
        if (missingOptional.length > 0) {
            console.warn('Optional environment variables not set (using defaults):');
            missingOptional.forEach(varName => {
                console.warn(`- ${varName}`);
            });
        }

        console.log('Environment validation passed');
    }

    async stop() {
        console.log('Shutting down application...');
        
        try {
            if (this.server) {
                this.server.stop();
            }
            
            if (this.bot) {
                await this.bot.stop('SIGTERM');
            }
            
            console.log('Application stopped gracefully');
            process.exit(0);
        } catch (error) {
            console.error('Error during shutdown:', error.message);
            process.exit(1);
        }
    }
}

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error.message);
    console.error(error.stack);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1);
});

// Start the application
if (require.main === module) {
    const app = new Application();
    
    // Handle graceful shutdown
    process.on('SIGINT', () => app.stop());
    process.on('SIGTERM', () => app.stop());
    
    app.start();
}

module.exports = Application;
