#!/usr/bin/env node

/**
 * Simple script to clean database
 * Usage: 
 *   node clean-db.js fake    # Remove only fake users
 *   node clean-db.js all     # Remove all users
 *   node clean-db.js codes   # Remove only codes
 *   node clean-db.js reset   # Complete reset
 */

const sqlite3 = require('sqlite3').verbose();
require('dotenv').config();

const dbPath = process.env.DB_PATH || './data/database.sqlite';

console.log('Database Cleaner Starting...');

function countRecords(db, tableName) {
    return new Promise((resolve, reject) => {
        db.get(`SELECT COUNT(*) as count FROM ${tableName}`, [], (err, row) => {
            if (err) reject(err);
            else resolve(row.count);
        });
    });
}

function cleanTable(db, tableName, condition = '') {
    return new Promise((resolve, reject) => {
        const query = condition ? 
            `DELETE FROM ${tableName} WHERE ${condition}` : 
            `DELETE FROM ${tableName}`;
            
        db.run(query, [], function(err) {
            if (err) reject(err);
            else resolve(this.changes);
        });
    });
}

async function main() {
    const action = process.argv[2] || 'help';
    const db = new sqlite3.Database(dbPath);
    
    try {
        // Show current state
        console.log('Current database state:');
        const userCount = await countRecords(db, 'users');
        const codeCount = await countRecords(db, 'codes');
        console.log(`Users: ${userCount}`);
        console.log(`Codes: ${codeCount}`);
        console.log('');
        
        switch(action.toLowerCase()) {
            case 'fake':
                console.log('Removing FAKE users only...');
                const deletedFake = await cleanTable(db, 'users', "telegram_id LIKE 'fake_%'");
                console.log(`${deletedFake} fake users removed`);
                break;
                
            case 'codes':
                console.log('Removing CODES only...');
                const deletedCodes = await cleanTable(db, 'codes');
                console.log(`${deletedCodes} codes removed`);
                break;
                
            case 'all':
                console.log('Removing ALL DATA...');
                const deletedUsers = await cleanTable(db, 'users');
                const deletedAllCodes = await cleanTable(db, 'codes');
                console.log(`${deletedUsers} users removed`);
                console.log(`${deletedAllCodes} codes removed`);
                break;
                
            case 'reset':
                console.log('RESETTING COMPLETE DATABASE...');
                await cleanTable(db, 'users');
                await cleanTable(db, 'codes');
                // Reset autoincrement
                db.run("DELETE FROM sqlite_sequence WHERE name='users'");
                db.run("DELETE FROM sqlite_sequence WHERE name='codes'");
                console.log('Database completely reset');
                break;
                
            default:
                console.log('USAGE:');
                console.log('');
                console.log('node clean-db.js fake     # Remove fake users only');
                console.log('node clean-db.js codes    # Remove codes only');
                console.log('node clean-db.js all      # Remove all data');
                console.log('node clean-db.js reset    # Complete reset');
                console.log('');
                console.log('WARNING: "all" and "reset" actions are irreversible');
                return;
        }
        
        // Show final state
        console.log('');
        console.log('Final state:');
        const finalUserCount = await countRecords(db, 'users');
        const finalCodeCount = await countRecords(db, 'codes');
        console.log(`Users: ${finalUserCount}`);
        console.log(`Codes: ${finalCodeCount}`);
        
        console.log('Cleaning completed successfully');
        
    } catch (error) {
        console.error('Error during cleaning:', error.message);
    } finally {
        db.close();
    }
}

main();
