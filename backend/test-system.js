#!/usr/bin/env node

/**
 * Simple system test to verify basic functionality
 */

const fs = require('fs');
require('dotenv').config();

console.log('System Test Starting...');

// Test 1: Environment variables
console.log('Testing environment variables...');
const requiredVars = ['TELEGRAM_BOT_TOKEN', 'META_ACCESS_TOKEN', 'META_PIXEL_ID', 'ADMIN_USER', 'ADMIN_PASS'];
let envOk = true;

requiredVars.forEach(varName => {
    if (!process.env[varName]) {
        console.error(`Missing required variable: ${varName}`);
        envOk = false;
    } else {
        console.log(`Required variable ${varName} is set`);
    }
});

// Test 2: File structure
console.log('Testing file structure...');
const requiredFiles = [
    'src/index.js',
    'src/bot.js', 
    'src/server.js',
    'src/db.js',
    'src/security.js',
    'src/metaService.js',
    'src/bonus.js',
    'package.json',
    '.env'
];

let filesOk = true;
requiredFiles.forEach(file => {
    if (fs.existsSync(file)) {
        console.log(`File exists: ${file}`);
    } else {
        console.error(`Missing file: ${file}`);
        filesOk = false;
    }
});

// Test 3: Dependencies
console.log('Testing dependencies...');
const deps = ['telegraf', 'express', 'axios', 'sqlite3', 'dotenv', 'cors'];
let depsOk = true;

deps.forEach(dep => {
    try {
        require(dep);
        console.log(`Dependency available: ${dep}`);
    } catch (error) {
        console.error(`Missing dependency: ${dep}`);
        depsOk = false;
    }
});

// Test 4: Database connection
console.log('Testing database connection...');
let dbOk = true;
try {
    const db = require('./src/db');
    console.log('Database module loaded successfully');
} catch (error) {
    console.error('Database module failed:', error.message);
    dbOk = false;
}

// Final report
console.log('\n=== SYSTEM TEST REPORT ===');
console.log(`Environment variables: ${envOk ? 'PASS' : 'FAIL'}`);
console.log(`File structure: ${filesOk ? 'PASS' : 'FAIL'}`);
console.log(`Dependencies: ${depsOk ? 'PASS' : 'FAIL'}`);
console.log(`Database: ${dbOk ? 'PASS' : 'FAIL'}`);

const allOk = envOk && filesOk && depsOk && dbOk;
console.log(`\nOverall: ${allOk ? 'SYSTEM READY' : 'NEEDS FIXES'}`);

process.exit(allOk ? 0 : 1);
