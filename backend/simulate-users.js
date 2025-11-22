#!/usr/bin/env node

/**
 * Simple script to add fake users for testing
 * Usage: node simulate-users.js [number_of_users]
 */

const sqlite3 = require('sqlite3').verbose();
const security = require('./src/security');
require('dotenv').config();

const dbPath = process.env.DB_PATH || './data/database.sqlite';

console.log('User Simulator Starting...');

function generateFakeUsers(count) {
    const users = [];
    const countries = ['+1', '+34', '+52', '+57', '+54', '+51'];
    const names = ['Ana', 'Carlos', 'María', 'José', 'Laura', 'Miguel', 'Sofia', 'Diego', 'Carmen', 'Luis'];
    
    for (let i = 1; i <= count; i++) {
        const telegramId = `fake_${1000000 + i}`;
        const country = countries[Math.floor(Math.random() * countries.length)];
        const phone = `${country}${Math.floor(Math.random() * 900000000) + 100000000}`;
        const phoneHash = security.hashPhone(phone);
        const firstName = names[Math.floor(Math.random() * names.length)];
        
        users.push({
            telegram_id: telegramId,
            phone_hash: phoneHash,
            username: `user${i}`,
            first_name: `${firstName}${i}`,
            created_at: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString()
        });
    }
    
    return users;
}

async function insertUsers(users) {
    return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(dbPath);
        const stmt = db.prepare(`
            INSERT INTO users (telegram_id, phone_hash, username, first_name, created_at) 
            VALUES (?, ?, ?, ?, ?)
        `);
        
        let completed = 0;
        let errors = 0;
        
        users.forEach(user => {
            stmt.run([
                user.telegram_id,
                user.phone_hash,
                user.username,
                user.first_name,
                user.created_at
            ], function(err) {
                if (err) {
                    errors++;
                } else {
                    completed++;
                    if (completed % 100 === 0) {
                        console.log(`Inserted ${completed} users...`);
                    }
                }
                
                if (completed + errors === users.length) {
                    stmt.finalize();
                    db.close();
                    resolve(completed);
                }
            });
        });
    });
}

async function main() {
    const userCount = process.argv[2] ? parseInt(process.argv[2]) : 100;
    
    console.log(`Generating ${userCount} fake users...`);
    
    const startTime = Date.now();
    const fakeUsers = generateFakeUsers(userCount);
    
    console.log('Inserting into database...');
    const inserted = await insertUsers(fakeUsers);
    
    const duration = (Date.now() - startTime) / 1000;
    
    console.log(`${inserted} fake users inserted successfully!`);
    console.log(`Time: ${duration.toFixed(2)} seconds`);
    console.log('You can now test the system with fake data.');
}

main().catch(console.error);
