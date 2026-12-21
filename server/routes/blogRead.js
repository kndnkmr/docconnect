// POST /api/blog-reads/:slug - one anonymous reading-depth beacon per page view (public).
// Sent as text/plain JSON by navigator.sendBeacon (no CORS preflight), so parse it as text.
const express = require('express');
const router = express.Router();
const { recordRead } = require('../controllers/blogReadController');
router.post('/:slug', express.text({ type: '*/*', limit: '2kb' }), recordRead);
module.exports = router;
