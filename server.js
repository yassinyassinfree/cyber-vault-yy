const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false
}));

// Enable CORS
app.use(cors());

// Serve static files (your HTML frontend)
app.use(express.static('public'));

// Proxy endpoint
app.use('/proxy', createProxyMiddleware({
    target: 'http://example.com', // This will be overridden
    changeOrigin: true,
    router: (req) => {
        // Get the target URL from query parameter
        const targetUrl = req.query.url;
        if (!targetUrl) {
            return 'http://example.com';
        }
        return targetUrl;
    },
    pathRewrite: (path, req) => {
        // Remove /proxy and ?url= from the path
        const targetUrl = req.query.url;
        if (!targetUrl) return '/';
        
        // Extract the path from the full URL
        try {
            const url = new URL(targetUrl);
            return url.pathname + url.search;
        } catch (e) {
            return '/';
        }
    },
    onProxyRes: (proxyRes, req, res) => {
        // Modify headers to allow embedding
        delete proxyRes.headers['x-frame-options'];
        delete proxyRes.headers['content-security-policy'];
        proxyRes.headers['Access-Control-Allow-Origin'] = '*';
    },
    onError: (err, req, res) => {
        console.error('Proxy error:', err);
        res.status(500).send('Proxy error occurred');
    }
}));

app.listen(PORT, () => {
    console.log(`CipherVault proxy server running on http://localhost:${PORT}`);
});