const security = require('./security');
const db = require('./db');

class BonusService {
    /**
     * Generate a unique alphanumeric bonus code
     * @param {number} length - Length of the code (default: 8)
     * @returns {string} - Generated code
     */
    generateCode(length = 8) {
        return security.generateSecureRandom(length);
    }

    /**
     * Assign a bonus code to a user
     * @param {number} userId - Database user ID
     * @param {object} bot - Telegram bot instance
     * @returns {Promise<object>} - Created code object
     */
    async assignBonusToUser(userId, bot) {
        try {
            // Generate unique code
            let code;
            let isUnique = false;
            let attempts = 0;
            const maxAttempts = 10;

            // Ensure code uniqueness
            while (!isUnique && attempts < maxAttempts) {
                code = this.generateCode();
                
                // Check if code already exists in database
                const existingCode = await this.getCodeByValue(code);
                if (!existingCode) {
                    isUnique = true;
                } else {
                    attempts++;
                    console.log(`Code ${code} already exists, generating new one (attempt ${attempts})`);
                }
            }

            if (!isUnique) {
                throw new Error('Failed to generate unique code after maximum attempts');
            }

            // Save code to database
            const codeRecord = await db.createCode(userId, code);
            console.log(`Bonus code ${code} assigned to user ${userId}`);

            // Get user data to send the code
            const user = await this.getUserById(userId);
            if (user && user.telegram_id && bot) {
                await this.sendCodeToUser(bot, user.telegram_id, code);
            }

            return codeRecord;

        } catch (error) {
            console.error('Error assigning bonus to user:', error.message);
            throw error;
        }
    }

    /**
     * Send bonus code to user via Telegram
     * @param {object} bot - Telegram bot instance
     * @param {string} telegramId - User's Telegram ID
     * @param {string} code - Bonus code
     */
    async sendCodeToUser(bot, telegramId, code) {
        try {
            const message = this.formatBonusMessage(code);
            
            await bot.telegram.sendMessage(telegramId, message, {
                parse_mode: 'HTML',
                reply_markup: {
                    inline_keyboard: [[
                        {
                            text: '🎮 Usar Código',
                            url: `https://your-casino-site.com/bonus?code=${code}` // Update with your casino URL
                        }
                    ]]
                }
            });

            console.log(`Bonus code sent to user ${telegramId}`);

        } catch (error) {
            console.error('Error sending code to user:', error.message);
            throw error;
        }
    }

    /**
     * Format the bonus message for Telegram
     * @param {string} code - Bonus code
     * @returns {string} - Formatted message
     */
    formatBonusMessage(code) {
        return `🎉 <b>¡Felicidades! Has recibido tu código de bono</b>

🎁 <b>Tu código:</b> <code>${code}</code>

📋 <b>Instrucciones:</b>
1. Haz clic en el botón "🎮 Usar Código" 
2. O copia el código y úsalo en nuestra plataforma
3. ¡Disfruta de tu bono especial!

⏰ <i>Este código es válido por tiempo limitado</i>
🔒 <i>Código único e intransferible</i>

¡Que tengas suerte! 🍀`;
    }

    /**
     * Get code by its value
     * @param {string} codeValue - Code value to search
     * @returns {Promise<object|null>} - Code record or null
     */
    async getCodeByValue(codeValue) {
        return new Promise((resolve, reject) => {
            const sql = 'SELECT * FROM codes WHERE code = ?';
            
            db.db.get(sql, [codeValue], (err, row) => {
                if (err) {
                    console.error('Error getting code by value:', err.message);
                    reject(err);
                } else {
                    resolve(row);
                }
            });
        });
    }

    /**
     * Get user by database ID
     * @param {number} userId - Database user ID
     * @returns {Promise<object|null>} - User record or null
     */
    async getUserById(userId) {
        return new Promise((resolve, reject) => {
            const sql = 'SELECT * FROM users WHERE id = ?';
            
            db.db.get(sql, [userId], (err, row) => {
                if (err) {
                    console.error('Error getting user by ID:', err.message);
                    reject(err);
                } else {
                    resolve(row);
                }
            });
        });
    }

    /**
     * Mark a code as used
     * @param {string} codeValue - Code value
     * @returns {Promise<boolean>} - Success status
     */
    async markCodeAsUsed(codeValue) {
        return new Promise((resolve, reject) => {
            const sql = 'UPDATE codes SET is_used = TRUE, used_at = CURRENT_TIMESTAMP WHERE code = ?';
            
            db.db.run(sql, [codeValue], function(err) {
                if (err) {
                    console.error('Error marking code as used:', err.message);
                    reject(err);
                } else {
                    console.log(`Code ${codeValue} marked as used`);
                    resolve(this.changes > 0);
                }
            });
        });
    }

    /**
     * Get user's bonus history
     * @param {number} userId - Database user ID
     * @returns {Promise<Array>} - Array of bonus codes
     */
    async getUserBonusHistory(userId) {
        try {
            return await db.getCodesByUserId(userId);
        } catch (error) {
            console.error('Error getting user bonus history:', error.message);
            throw error;
        }
    }

    /**
     * Get bonus statistics
     * @returns {Promise<object>} - Bonus statistics
     */
    async getBonusStats() {
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT 
                    COUNT(*) as total_codes,
                    COUNT(CASE WHEN is_used = TRUE THEN 1 END) as used_codes,
                    COUNT(CASE WHEN is_used = FALSE THEN 1 END) as unused_codes,
                    COUNT(DISTINCT user_id) as unique_users
                FROM codes
            `;
            
            db.db.get(sql, [], (err, row) => {
                if (err) {
                    console.error('Error getting bonus stats:', err.message);
                    reject(err);
                } else {
                    resolve({
                        total_codes: row.total_codes || 0,
                        used_codes: row.used_codes || 0,
                        unused_codes: row.unused_codes || 0,
                        unique_users: row.unique_users || 0,
                        usage_rate: row.total_codes > 0 ? ((row.used_codes / row.total_codes) * 100).toFixed(2) : 0
                    });
                }
            });
        });
    }
}

module.exports = new BonusService();
