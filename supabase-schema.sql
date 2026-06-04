-- Run this in your Supabase SQL Editor (https://cdyroiorxieluyldnwos.supabase.co)

-- Enable Row Level Security (recommended)
ALTER DATABASE postgres SET "app.jwt_secret" TO 'your-jwt-secret';

-- Create users table
CREATE TABLE IF NOT EXISTS users (
    username TEXT PRIMARY KEY,
    password TEXT NOT NULL,
    isAdmin BOOLEAN DEFAULT FALSE,
    title TEXT DEFAULT 'Member',
    avatar TEXT,
    online BOOLEAN DEFAULT FALSE,
    lastSeen BIGINT,
    securityQuestions JSONB
);

-- Create updates table
CREATE TABLE IF NOT EXISTS updates (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    timestamp BIGINT NOT NULL
);

-- Create chats table
CREATE TABLE IF NOT EXISTS chats (
    id SERIAL PRIMARY KEY,
    chat_id TEXT NOT NULL,
    sender TEXT NOT NULL,
    text TEXT NOT NULL,
    timestamp BIGINT NOT NULL
);

-- Create snippets table
CREATE TABLE IF NOT EXISTS snippets (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    language TEXT NOT NULL,
    visibility TEXT NOT NULL,
    code TEXT NOT NULL,
    author TEXT NOT NULL,
    timestamp BIGINT NOT NULL,
    sharedWith TEXT[] DEFAULT '{}'
);

-- Insert default admin user (optional)
INSERT INTO users (username, password, isAdmin, title, securityQuestions)
VALUES ('admin', 'admin123', TRUE, 'System Administrator', 
    '{"q1": "What was your first pet''s name?", "a1": "fluffy", 
      "q2": "What city were you born in?", "a2": "new york", 
      "q3": "What is your favorite color?", "a3": "green"}'::jsonb
)
ON CONFLICT (username) DO NOTHING;

-- Insert sample update
INSERT INTO updates (title, content, timestamp)
VALUES ('System Online', 'CipherVault v2.0 is now operational with Supabase backend.', EXTRACT(EPOCH FROM NOW()) * 1000);

-- Enable Realtime for chats (for live messaging)
ALTER TABLE chats REPLICA IDENTITY FULL;

-- Create index for faster chat queries
CREATE INDEX IF NOT EXISTS idx_chats_chat_id ON chats(chat_id);
