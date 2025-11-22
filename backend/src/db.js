const sqlite3 = require('sqlite3').verbose();
const path = require('path');
require('dotenv').config();

class Database {
    constructor() {
        this.dbPath = process.env.DB_PATH || './data/database.sqlite';
        this.db = null;
    }

    async connect() {
        return new Promise((resolve, reject) => {
            this.db = new sqlite3.Database(this.dbPath, (err) => {
                if (err) {
                    console.error('Error opening database:', err.message);
                    reject(err);
                } else {
                    console.log('Connected to SQLite database');
                    this.initializeTables()
                        .then(() => resolve())
                        .catch(reject);
                }
            });
        });
    }

    async initializeTables() {
        return new Promise((resolve, reject) => {
            const createUsersTable = `
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    telegram_id TEXT UNIQUE NOT NULL,
                    username TEXT,
                    first_name TEXT,
                    last_name TEXT,
                    phone_hash TEXT NOT NULL,
                    phone_raw TEXT,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `;

            const createCodesTable = `
                CREATE TABLE IF NOT EXISTS codes (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER NOT NULL,
                    code TEXT UNIQUE NOT NULL,
                    is_used BOOLEAN DEFAULT FALSE,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    used_at DATETIME,
                    FOREIGN KEY (user_id) REFERENCES users (id)
                )
            `;

            this.db.serialize(() => {
                this.db.run(createUsersTable, (err) => {
                    if (err) {
                        console.error('Error creating users table:', err.message);
                        reject(err);
                        return;
                    }
                    console.log('Users table created or already exists');
                });

                this.db.run(createCodesTable, (err) => {
                    if (err) {
                        console.error('Error creating codes table:', err.message);
                        reject(err);
                        return;
                    }
                    console.log('Codes table created or already exists');
                    resolve();
                });
            });
        });
    }

    async createUser(userData) {
        return new Promise((resolve, reject) => {
            const { telegram_id, username, first_name, last_name, phone_hash, phone_raw } = userData;
            
            const sql = `
                INSERT OR REPLACE INTO users 
                (telegram_id, username, first_name, last_name, phone_hash, phone_raw, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
            `;

            this.db.run(sql, [telegram_id, username, first_name, last_name, phone_hash, phone_raw], function(err) {
                if (err) {
                    console.error('Error creating user:', err.message);
                    reject(err);
                } else {
                    console.log(`User created/updated with ID: ${this.lastID}`);
                    resolve({ id: this.lastID, telegram_id });
                }
            });
        });
    }

    async getUserByTelegramId(telegram_id) {
        return new Promise((resolve, reject) => {
            const sql = 'SELECT * FROM users WHERE telegram_id = ?';
            
            this.db.get(sql, [telegram_id], (err, row) => {
                if (err) {
                    console.error('Error getting user:', err.message);
                    reject(err);
                } else {
                    resolve(row);
                }
            });
        });
    }

    async getAllUsers() {
        return new Promise((resolve, reject) => {
            const sql = 'SELECT * FROM users ORDER BY created_at DESC';
            
            this.db.all(sql, [], (err, rows) => {
                if (err) {
                    console.error('Error getting all users:', err.message);
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
    }

    async createCode(userId, code) {
        return new Promise((resolve, reject) => {
            const sql = 'INSERT INTO codes (user_id, code) VALUES (?, ?)';
            
            this.db.run(sql, [userId, code], function(err) {
                if (err) {
                    console.error('Error creating code:', err.message);
                    reject(err);
                } else {
                    console.log(`Code created with ID: ${this.lastID}`);
                    resolve({ id: this.lastID, code });
                }
            });
        });
    }

    async getCodesByUserId(userId) {
        return new Promise((resolve, reject) => {
            const sql = 'SELECT * FROM codes WHERE user_id = ? ORDER BY created_at DESC';
            
            this.db.all(sql, [userId], (err, rows) => {
                if (err) {
                    console.error('Error getting codes:', err.message);
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
    }

    async close() {
        return new Promise((resolve, reject) => {
            if (this.db) {
                this.db.close((err) => {
                    if (err) {
                        console.error('Error closing database:', err.message);
                        reject(err);
                    } else {
                        console.log('Database connection closed');
                        resolve();
                    }
                });
            } else {
                resolve();
            }
        });
    }
}

module.exports = new Database();
