const { Telegraf, Markup } = require('telegraf');
const db = require('./db');
const security = require('./security');
const metaService = require('./metaService');
const bonusService = require('./bonus');
require('dotenv').config();

class TelegramBot {
    constructor() {
        this.bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);
        this.setupHandlers();
        this.setupErrorHandling();
    }

    setupHandlers() {
        // Start command handler
        this.bot.start(async (ctx) => {
            try {
                console.log(`New user started bot: ${ctx.from.id} (@${ctx.from.username || 'undefined'})`);
                
                const welcomeMessage = `🎰 <b>¡Bienvenido al Casino Bot!</b>

Hola ${ctx.from.first_name || 'jugador'}! 👋

Para comenzar y recibir tu <b>bono de bienvenida</b>, necesito que compartas tu número de teléfono.

🔒 <i>Tu información está completamente segura y protegida</i>
🎁 <i>Recibirás tu código de bono inmediatamente</i>

👇 <b>Presiona el botón de abajo para compartir tu teléfono</b>`;

                await ctx.replyWithHTML(welcomeMessage, 
                    Markup.keyboard([
                        Markup.button.contactRequest('📱 Compartir mi teléfono')
                    ]).resize()
                );

            } catch (error) {
                console.error('Error in start handler:', error.message);
                await ctx.reply('Error ocurrió un error. Por favor, intenta nuevamente.');
            }
        });

        // Contact handler - This is where the magic happens!
        this.bot.on('contact', async (ctx) => {
            try {
                const contact = ctx.message.contact;
                const user = ctx.from;

                console.log(`Contact received from user ${user.id}:`, {
                    phone: contact.phone_number,
                    first_name: contact.first_name,
                    user_id: contact.user_id
                });

                // Validate that the contact belongs to the user
                if (contact.user_id !== user.id) {
                    await ctx.reply('Por favor, comparte tu propio número de teléfono.');
                    return;
                }

                // Hash the phone number for privacy
                const phoneHash = security.hashPhone(contact.phone_number);
                
                // Prepare user data for database and Meta
                const userData = {
                    telegram_id: user.id.toString(),
                    username: user.username || null,
                    first_name: user.first_name || contact.first_name || null,
                    last_name: user.last_name || contact.last_name || null,
                    phone_hash: phoneHash,
                    phone_raw: contact.phone_number, // Store raw for internal use
                    phone: contact.phone_number // For Meta CAPI
                };

                // Send processing message
                const processingMsg = await ctx.reply('Procesando tu información...');

                // Save user to database
                const dbUser = await db.createUser(userData);
                console.log(`User saved to database:`, dbUser);

                // Send Lead event to Meta CAPI
                try {
                    await metaService.sendLeadEvent(userData);
                    console.log(`Lead event sent to Meta for user ${user.id}`);
                } catch (metaError) {
                    console.error('Meta CAPI error (non-blocking):', metaError.message);
                    // Continue execution even if Meta fails
                }

                // Assign bonus to user
                try {
                    await bonusService.assignBonusToUser(dbUser.id, this.bot);
                    console.log(`Bonus assigned to user ${user.id}`);
                } catch (bonusError) {
                    console.error('Bonus assignment error:', bonusError.message);
                    // Send manual bonus message if automatic fails
                    await ctx.reply('¡Bienvenido! Tu código de bono será enviado en breve.');
                }

                // Delete processing message
                try {
                    await ctx.deleteMessage(processingMsg.message_id);
                } catch (deleteError) {
                    // Ignore delete errors
                }

                // Send success message
                const successMessage = `¡Registro completado exitosamente!

¡Bienvenido a nuestra comunidad, ${user.first_name}!

Tu número ha sido verificado y registrado de forma segura
Tu código de bono ha sido enviado
Ahora formas parte de nuestro sistema de seguimiento

¡Que tengas mucha suerte en tus juegos!`;

                await ctx.replyWithHTML(successMessage, 
                    Markup.removeKeyboard()
                );

            } catch (error) {
                console.error('Error processing contact:', error.message);
                await ctx.reply('Ocurrió un error procesando tu información. Por favor, contacta al soporte.');
            }
        });

        // Help command
        this.bot.help(async (ctx) => {
            const helpMessage = `<b>Ayuda - Casino Bot</b>

<b>Comandos disponibles:</b>
/start - Iniciar el bot y registrarse
/help - Mostrar esta ayuda
/status - Ver tu estado actual

<b>¿Cómo funciona?</b>
1. Usa /start para comenzar
2. Comparte tu número de teléfono
3. Recibe tu código de bono
4. ¡Disfruta jugando!

<b>¿Necesitas ayuda?</b>
Contacta a nuestro equipo de soporte: @support

Tu información está completamente protegida`;

            await ctx.replyWithHTML(helpMessage);
        });

        // Status command
        this.bot.command('status', async (ctx) => {
            try {
                const user = await db.getUserByTelegramId(ctx.from.id.toString());
                
                if (!user) {
                    await ctx.reply('No estás registrado. Usa /start para registrarte.');
                    return;
                }

                const codes = await bonusService.getUserBonusHistory(user.id);
                const totalCodes = codes.length;
                const usedCodes = codes.filter(code => code.is_used).length;

                await ctx.reply(`Tu estado:\n\nID: ${user.id}\nTeléfono: ${user.phone_hash.substring(0, 8)}...\nRegistrado: ${new Date(user.created_at).toLocaleDateString()}\n\nGracias por usar nuestro bot!`);

            } catch (error) {
                console.error('Error in status command:', error.message);
                await ctx.reply('Error obteniendo tu estado. Inténtalo de nuevo.');
            }
        });

        // Handle other text messages
        this.bot.on('text', async (ctx) => {
            const message = ctx.message.text.toLowerCase();
            
            if (message.includes('hola') || message.includes('hello')) {
                await ctx.reply('¡Hola! Usa /start para comenzar o /help para obtener ayuda.');
            } else if (message.includes('ayuda') || message.includes('help')) {
                await ctx.telegram.sendMessage(ctx.chat.id, '/help');
            } else {
                await ctx.reply('No entiendo ese comando. Usa /help para ver los comandos disponibles.');
            }
        });
    }

    setupErrorHandling() {
        this.bot.catch((err, ctx) => {
            console.error('Bot error:', err);
            console.error('Context:', {
                update_id: ctx.update.update_id,
                user_id: ctx.from?.id,
                chat_id: ctx.chat?.id
            });
            
            // Try to send error message to user
            try {
                ctx.reply('Ocurrió un error interno. Por favor, intenta nuevamente.');
            } catch (replyError) {
                console.error('Failed to send error message to user:', replyError.message);
            }
        });

        // Handle process termination
        process.once('SIGINT', () => this.stop('SIGINT'));
        process.once('SIGTERM', () => this.stop('SIGTERM'));
    }

    async launch() {
        try {
            console.log('Starting Telegram bot...');
            
            // Connect to database first
            await db.connect();
            console.log('Database connected');

            // Launch bot
            await this.bot.launch();
            console.log('Telegram bot is running');
            console.log('Bot username:', (await this.bot.telegram.getMe()).username);

        } catch (error) {
            console.error('Failed to launch bot:', error.message);
            process.exit(1);
        }
    }

    async stop(signal) {
        console.log(`\nReceived ${signal}, stopping bot...`);
        
        try {
            this.bot.stop(signal);
            await db.close();
            console.log('Shutting down bot...');
            process.exit(0);
        } catch (error) {
            console.error('Error stopping bot:', error.message);
            process.exit(1);
        }
    }

    // Method to send broadcast messages (used by API)
    async sendBroadcastMessage(message, userIds = null) {
        try {
            const users = userIds || await db.getAllUsers();
            const delay = parseInt(process.env.MESSAGE_DELAY) || 500;
            let successCount = 0;
            let errorCount = 0;

            console.log(`Starting broadcast to ${users.length} users with ${delay}ms delay`);

            for (const user of users) {
                try {
                    await this.bot.telegram.sendMessage(user.telegram_id, message, {
                        parse_mode: 'HTML'
                    });
                    successCount++;
                    console.log(`Message sent to user ${user.telegram_id}`);
                } catch (error) {
                    errorCount++;
                    console.error(`Failed to send message to user ${user.telegram_id}:`, error.message);
                }

                // Rate limiting delay
                if (delay > 0) {
                    await new Promise(resolve => setTimeout(resolve, delay));
                }
            }

            console.log(`Broadcast completed: ${successCount} success, ${errorCount} errors`);
            return { successCount, errorCount, totalUsers: users.length };

        } catch (error) {
            console.error('Broadcast error:', error.message);
            throw error;
        }
    }

    getInstance() {
        return this.bot;
    }
}

module.exports = TelegramBot;
