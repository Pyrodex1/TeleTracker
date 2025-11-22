const axios = require('axios');
const security = require('./security');
require('dotenv').config();

class MetaService {
    constructor() {
        this.accessToken = process.env.META_ACCESS_TOKEN;
        this.pixelId = process.env.META_PIXEL_ID;
        this.testEventCode = process.env.META_TEST_EVENT_CODE;
        this.apiVersion = 'v18.0';
        this.baseUrl = `https://graph.facebook.com/${this.apiVersion}`;
    }

    /**
     * Send event to Meta Conversions API
     * @param {string} eventName - Name of the event (e.g., 'Lead', 'Purchase')
     * @param {object} userData - User data object
     * @returns {Promise<object>} - API response
     */
    async sendEvent(eventName, userData) {
        try {
            if (!this.accessToken || !this.pixelId) {
                throw new Error('Meta credentials not configured. Check META_ACCESS_TOKEN and META_PIXEL_ID in .env');
            }

            const eventData = this.buildEventData(eventName, userData);
            const url = `${this.baseUrl}/${this.pixelId}/events`;

            const payload = {
                data: [eventData],
                access_token: this.accessToken
            };

            // Add test event code if in development/testing
            if (this.testEventCode && process.env.NODE_ENV !== 'production') {
                payload.test_event_code = this.testEventCode;
                console.log('Sending test event to Meta CAPI');
            }

            console.log('Sending event to Meta CAPI:', {
                event_name: eventName,
                pixel_id: this.pixelId,
                user_id: userData.telegram_id,
                test_mode: !!this.testEventCode
            });

            const response = await axios.post(url, payload, {
                headers: {
                    'Content-Type': 'application/json'
                },
                timeout: 10000 // 10 second timeout
            });

            console.log('Meta CAPI response:', response.data);
            return response.data;

        } catch (error) {
            console.error('Error sending event to Meta CAPI:', {
                message: error.message,
                response: error.response?.data,
                status: error.response?.status
            });
            throw error;
        }
    }

    /**
     * Build event data structure for Meta CAPI
     * @param {string} eventName - Event name
     * @param {object} userData - User data
     * @returns {object} - Formatted event data
     */
    buildEventData(eventName, userData) {
        const eventTime = Math.floor(Date.now() / 1000); // Unix timestamp
        
        const eventData = {
            event_name: eventName,
            event_time: eventTime,
            event_source_url: 'https://t.me/your_bot', // Update with your bot URL
            action_source: 'other', // Since it's coming from Telegram
            user_data: this.buildUserData(userData),
            custom_data: {
                source: 'telegram_bot',
                bot_version: '1.0.0'
            }
        };

        // Add event ID for deduplication
        eventData.event_id = this.generateEventId(userData.telegram_id, eventName, eventTime);

        return eventData;
    }

    /**
     * Build user data for Meta CAPI (hashed for privacy)
     * @param {object} userData - Raw user data
     * @returns {object} - Formatted and hashed user data
     */
    buildUserData(userData) {
        const userDataForMeta = {};

        // Hash phone number if available
        if (userData.phone) {
            try {
                userDataForMeta.ph = [security.hashPhone(userData.phone)];
            } catch (error) {
                console.error('Error hashing phone:', error.message);
            }
        }

        // Hash first name if available
        if (userData.first_name) {
            userDataForMeta.fn = [security.hashData(userData.first_name.toLowerCase())];
        }

        // Hash last name if available
        if (userData.last_name) {
            userDataForMeta.ln = [security.hashData(userData.last_name.toLowerCase())];
        }

        // External ID (Telegram ID) - hashed for privacy
        if (userData.telegram_id) {
            userDataForMeta.external_id = [security.hashData(userData.telegram_id.toString())];
        }

        // Client IP address (if available from context)
        if (userData.client_ip_address) {
            userDataForMeta.client_ip_address = userData.client_ip_address;
        }

        // Client user agent (if available from context)
        if (userData.client_user_agent) {
            userDataForMeta.client_user_agent = userData.client_user_agent;
        }

        return userDataForMeta;
    }

    /**
     * Generate unique event ID for deduplication
     * @param {string} telegramId - Telegram user ID
     * @param {string} eventName - Event name
     * @param {number} eventTime - Event timestamp
     * @returns {string} - Unique event ID
     */
    generateEventId(telegramId, eventName, eventTime) {
        const data = `${telegramId}_${eventName}_${eventTime}`;
        return security.hashData(data).substring(0, 16); // First 16 characters
    }

    /**
     * Send Lead event specifically
     * @param {object} userData - User data
     * @returns {Promise<object>} - API response
     */
    async sendLeadEvent(userData) {
        return this.sendEvent('Lead', userData);
    }

    /**
     * Send Purchase event specifically
     * @param {object} userData - User data
     * @param {object} purchaseData - Purchase details
     * @returns {Promise<object>} - API response
     */
    async sendPurchaseEvent(userData, purchaseData = {}) {
        const enhancedUserData = {
            ...userData,
            custom_data: {
                ...userData.custom_data,
                currency: purchaseData.currency || 'USD',
                value: purchaseData.value || 0
            }
        };
        
        return this.sendEvent('Purchase', enhancedUserData);
    }

    /**
     * Test the connection to Meta CAPI
     * @returns {Promise<boolean>} - True if connection is successful
     */
    async testConnection() {
        try {
            const testUserData = {
                telegram_id: '123456789',
                first_name: 'Test',
                phone: '+1234567890'
            };

            await this.sendEvent('PageView', testUserData);
            console.log('Meta CAPI connection test successful');
            return true;
        } catch (error) {
            console.error('Meta CAPI connection test failed:', error.message);
            return false;
        }
    }
}

module.exports = new MetaService();
