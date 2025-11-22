const crypto = require('crypto');

class Security {
    /**
     * Hash data using SHA256 for privacy compliance
     * @param {string} str - The string to hash
     * @returns {string} - The hashed string
     */
    hashData(str) {
        if (!str || typeof str !== 'string') {
            throw new Error('Input must be a non-empty string');
        }

        return crypto
            .createHash('sha256')
            .update(str.trim())
            .digest('hex');
    }

    /**
     * Hash phone number with normalization
     * @param {string} phone - The phone number to hash
     * @returns {string} - The hashed phone number
     */
    hashPhone(phone) {
        if (!phone) {
            throw new Error('Phone number is required');
        }

        // Normalize phone number (remove spaces, dashes, parentheses)
        const normalizedPhone = phone.replace(/[\s\-\(\)]/g, '');
        
        // Ensure it starts with + for international format
        const internationalPhone = normalizedPhone.startsWith('+') 
            ? normalizedPhone 
            : `+${normalizedPhone}`;

        return this.hashData(internationalPhone);
    }

    /**
     * Generate a secure random string for codes
     * @param {number} length - Length of the random string
     * @returns {string} - Random alphanumeric string
     */
    generateSecureRandom(length = 8) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let result = '';
        
        for (let i = 0; i < length; i++) {
            const randomIndex = crypto.randomInt(0, chars.length);
            result += chars[randomIndex];
        }
        
        return result;
    }

    /**
     * Validate admin credentials
     * @param {string} username - Username to validate
     * @param {string} password - Password to validate
     * @returns {boolean} - True if credentials are valid
     */
    validateAdminCredentials(username, password) {
        const adminUser = process.env.ADMIN_USER;
        const adminPass = process.env.ADMIN_PASS;

        if (!adminUser || !adminPass) {
            console.error('Admin credentials not configured in environment variables');
            return false;
        }

        return username === adminUser && password === adminPass;
    }

    /**
     * Create a simple authentication token
     * @param {string} username - Username
     * @returns {string} - Simple token for session management
     */
    createAuthToken(username) {
        const timestamp = Date.now();
        const data = `${username}:${timestamp}`;
        return Buffer.from(data).toString('base64');
    }

    /**
     * Verify authentication token
     * @param {string} token - Token to verify
     * @returns {object|null} - Decoded token data or null if invalid
     */
    verifyAuthToken(token) {
        try {
            const decoded = Buffer.from(token, 'base64').toString('ascii');
            const [username, timestamp] = decoded.split(':');
            
            // Token expires after 24 hours
            const tokenAge = Date.now() - parseInt(timestamp);
            const maxAge = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
            
            if (tokenAge > maxAge) {
                return null;
            }

            return { username, timestamp: parseInt(timestamp) };
        } catch (error) {
            console.error('Error verifying token:', error.message);
            return null;
        }
    }
}

module.exports = new Security();
