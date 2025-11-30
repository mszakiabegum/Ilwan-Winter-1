
// server.js - ILWAN Telegram CMS (Robust Version)
// Run command: node server.js

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const TelegramBot = require('node-telegram-bot-api');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// --- CONFIG ---
const BOT_TOKEN = '8441752214:AAHZhs_ESPhy1kNTA7YDkfwiUuzitUTYxdE';
const ADMIN_CHAT_ID = '5026906162'; 
const DB_FILE = path.join(__dirname, 'products.json');
const DELETED_FILE = path.join(__dirname, 'deleted.json');

// --- AUTO-INIT DATABASES ---
// If files don't exist, create them to prevent crashes
if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, '[]');
    console.log('Created products.json');
}
if (!fs.existsSync(DELETED_FILE)) {
    fs.writeFileSync(DELETED_FILE, '[]');
    console.log('Created deleted.json');
}

const bot = new TelegramBot(BOT_TOKEN, { polling: true });

// --- FILE HELPERS ---
const readJSON = (file) => {
    try { 
        if (!fs.existsSync(file)) return [];
        return JSON.parse(fs.readFileSync(file, 'utf8')); 
    } catch (e) { 
        console.error(`Error reading ${file}:`, e);
        return []; 
    }
};

const writeJSON = (file, data) => {
    try {
        fs.writeFileSync(file, JSON.stringify(data, null, 2));
    } catch (e) {
        console.error(`Error writing ${file}:`, e);
    }
};

// --- API ROUTES (Frontend connects here) ---
app.get('/products', (req, res) => {
    res.json(readJSON(DB_FILE));
});

app.get('/deleted-products', (req, res) => {
    res.json(readJSON(DELETED_FILE));
});

// --- TELEGRAM LOGIC ---
const uploadSessions = {};

// 1. START UPLOAD COMMAND
bot.onText(/\/upload/, (msg) => {
    const chatId = msg.chat.id;
    if (String(chatId) !== ADMIN_CHAT_ID) return;

    // Generate Unique Code
    const products = readJSON(DB_FILE);
    
    // Logic: Find highest ID number from "ILW-XXX" to generate next
    let maxCode = 23; // Start counting after your static products (1-23)
    products.forEach(p => {
        const match = p.code && p.code.match(/ILW-(\d+)/);
        if (match) maxCode = Math.max(maxCode, parseInt(match[1]));
    });
    
    const newCode = `ILW-${String(maxCode + 1).padStart(3, '0')}`;
    const newId = Date.now(); // Unique ID for React key

    uploadSessions[chatId] = { step: 'AWAITING_DETAILS', code: newCode, id: newId };

    const template = `
নাম: 
অফার প্রাইস: 
রেগুলার প্রাইস: 
ক্যাটাগরি: 
ছবি: 
বর্ণনা: `;

    bot.sendMessage(chatId, `📦 <b>নতুন প্রোডাক্ট আপলোড</b>\nকোড: <b>${newCode}</b>\n\nনিচের ফরম্যাটটি কপি করে পূরণ করে পাঠান:\n<pre>${template}</pre>\n\n(ক্যাটাগরি: GENTS, LADIES, বা UNISEX)\n(ছবি: ডাইরেক্ট ইমেজ লিংক দিন)`, { parse_mode: 'HTML' });
});

// 2. DELETE COMMAND
bot.onText(/\/delete (.+)/, (msg, match) => {
    const chatId = msg.chat.id;
    if (String(chatId) !== ADMIN_CHAT_ID) return;

    const code = match[1].trim().toUpperCase();
    
    // 1. Add to Blacklist (This hides legacy products from frontend)
    const deleted = readJSON(DELETED_FILE);
    if (!deleted.includes(code)) {
        deleted.push(code);
        writeJSON(DELETED_FILE, deleted);
    }

    // 2. Remove from Dynamic DB (If it was a newly added product)
    let products = readJSON(DB_FILE);
    const initialLen = products.length;
    products = products.filter(p => p.code !== code);
    
    // Always write to DB to ensure consistency
    if (products.length !== initialLen) {
        writeJSON(DB_FILE, products);
    }

    bot.sendMessage(chatId, `🗑️ প্রোডাক্ট <b>${code}</b> ডিলিট করা হয়েছে।\nএটি ওয়েবসাইট থেকে সরে যাবে।`, { parse_mode: 'HTML' });
});

// 3. HANDLE DETAILS MESSAGE
bot.on('message', (msg) => {
    const chatId = msg.chat.id;
    if (String(chatId) !== ADMIN_CHAT_ID) return;
    
    // Ignore commands
    if (msg.text?.startsWith('/')) return;

    const session = uploadSessions[chatId];
    if (session && session.step === 'AWAITING_DETAILS') {
        // Support Text OR Caption (if user sends photo with text)
        const text = msg.text || msg.caption || "";

        // Helper to find value by multiple possible keys
        const parse = (keyArr) => {
            for (const key of keyArr) {
                // Regex looks for "Key: Value" or "Key - Value"
                const regex = new RegExp(`${key}[:\\-]\\s*(.+)`, 'i');
                const match = text.match(regex);
                if (match) return match[1].trim();
            }
            return null;
        };

        const name = parse(['নাম', 'Name', 'Product Name']);
        const price = parse(['অফার প্রাইস', 'দাম', 'Price', 'Offer Price', 'Selling Price']);
        const regular = parse(['রেগুলার প্রাইস', 'রেগুলার', 'Regular Price']);
        const category = parse(['ক্যাটাগরি', 'Category']);
        const image = parse(['ছবি', 'Image', 'Link', 'Image URL']);
        const desc = parse(['বর্ণনা', 'Description', 'Desc']);

        // Validation
        if (!name || !price || !image) {
            bot.sendMessage(chatId, `⚠️ <b>তথ্য অসম্পূর্ণ!</b>\nঅন্তত নাম, অফার প্রাইস এবং ছবির লিংক থাকতে হবে।\n\nআপনি যা পাঠিয়েছেন:\n${text.substring(0, 50)}...`, { parse_mode: 'HTML' });
            return;
        }

        const offerPrice = Number(price.replace(/[^0-9.]/g, ''));
        const regularPriceVal = regular ? Number(regular.replace(/[^0-9.]/g, '')) : Math.round(offerPrice * 1.25);

        const newProduct = {
            id: session.id,
            code: session.code,
            name: name,
            price: offerPrice,
            regularPrice: regularPriceVal,
            category: category ? category.toUpperCase() : 'UNISEX', // Default
            image: image,
            description: desc || '',
            isNew: true
        };

        // Save to Database
        const products = readJSON(DB_FILE);
        products.push(newProduct);
        writeJSON(DB_FILE, products);

        // Clear Session
        delete uploadSessions[chatId];

        // Success Message
        bot.sendMessage(chatId, `✅ <b>প্রোডাক্ট যুক্ত হয়েছে!</b>\n\nকোড: ${newProduct.code}\nনাম: ${newProduct.name}\nদাম: ${newProduct.price}`, { parse_mode: 'HTML' });
        // Try to send preview
        try {
            bot.sendPhoto(chatId, newProduct.image);
        } catch (e) {
            bot.sendMessage(chatId, "(ছবির লিংকটি টেলিগ্রামে প্রিভিউ করা যাচ্ছে না, তবে ওয়েবসাইটে কাজ করবে)");
        }
    }
});

app.listen(PORT, () => console.log(`ILWAN Server running on port ${PORT}`));
