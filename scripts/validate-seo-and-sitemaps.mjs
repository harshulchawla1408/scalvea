import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '../dist');
const publicDir = path.resolve(__dirname, '../public');

console.log('=== COMPREHENSIVE TECHNICAL SEO & SITEMAP VALIDATION ===\n');

let passCount = 0;
let failCount = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`✅ PASS: ${message}`);
    passCount++;
  } else {
    console.error(`❌ FAIL: ${message}`);
    failCount++;
  }
}

// 1. Validate main sitemap.xml exists and is valid XML
const distSitemap = path.join(distDir, 'sitemap.xml');
const publicSitemap = path.join(publicDir, 'sitemap.xml');

assert(fs.existsSync(distSitemap), 'dist/sitemap.xml exists');
assert(fs.existsSync(publicSitemap), 'public/sitemap.xml exists');

const sitemapContent = fs.readFileSync(distSitemap, 'utf8');
assert(sitemapContent.startsWith('<?xml version="1.0" encoding="UTF-8"?>'), 'sitemap.xml starts with valid UTF-8 XML declaration');
assert(sitemapContent.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'), 'sitemap.xml has valid sitemap namespace');
assert(!sitemapContent.includes('<!DOCTYPE html>'), 'sitemap.xml is NOT HTML');

// Count URLs in sitemap
const locMatches = sitemapContent.matchAll(/<loc>([^<]+)<\/loc>/g);
const sitemapUrls = Array.from(locMatches).map(m => m[1]);
assert(sitemapUrls.length === 26, `sitemap.xml contains exactly 26 canonical URLs (found ${sitemapUrls.length})`);

// Verify all URLs belong to https://scalvea.com and have no query params
const invalidHostUrls = sitemapUrls.filter(u => !u.startsWith('https://scalvea.com/'));
assert(invalidHostUrls.length === 0, 'All sitemap URLs use canonical hostname https://scalvea.com');
const queryParamUrls = sitemapUrls.filter(u => u.includes('?'));
assert(queryParamUrls.length === 0, 'No query parameters exist in sitemap URLs');

// Verify NO /videos URLs exist in sitemap.xml
const videoInSitemap = sitemapUrls.filter(loc => loc.includes('/videos'));
assert(videoInSitemap.length === 0, `No /videos URLs in sitemap.xml (found ${videoInSitemap.length})`);

// 2. Validate video-sitemap.xml is completely retired and removed
const distVideoSitemap = path.join(distDir, 'video-sitemap.xml');
const publicVideoSitemap = path.join(publicDir, 'video-sitemap.xml');

assert(!fs.existsSync(distVideoSitemap), 'dist/video-sitemap.xml does NOT exist (safely retired)');
assert(!fs.existsSync(publicVideoSitemap), 'public/video-sitemap.xml does NOT exist (safely retired)');

// 3. Validate NO prerendered /videos directory or pages exist in dist/
const videoDistDir = path.join(distDir, 'videos');
assert(!fs.existsSync(videoDistDir), 'dist/videos/ directory does NOT exist (no stale HTML generated)');

// 4. Validate policy pages have NO noindex
const policyPages = [
  'privacy-policy',
  'terms-of-service',
  'payment-policy',
  'cancellation-policy',
  'shipping-policy',
  'returns-policy'
];

policyPages.forEach(p => {
  const pagePath = path.join(distDir, p, 'index.html');
  assert(fs.existsSync(pagePath), `Policy page exists: dist/${p}/index.html`);
  if (fs.existsSync(pagePath)) {
    const html = fs.readFileSync(pagePath, 'utf8');
    assert(!html.includes('noindex'), `Policy page does NOT contain accidental noindex: ${p}`);
  }
});

// 5. Validate robots.txt
const robotsPath = path.join(distDir, 'robots.txt');
assert(fs.existsSync(robotsPath), 'dist/robots.txt exists');
const robotsText = fs.readFileSync(robotsPath, 'utf8');
assert(!robotsText.includes('Allow: /videos'), 'robots.txt does NOT allow /videos');
assert(!robotsText.includes('video-sitemap.xml'), 'robots.txt does NOT reference video-sitemap.xml');
assert(!robotsText.includes('Disallow: /support'), 'robots.txt does NOT block /support');
assert(robotsText.includes('Sitemap: https://scalvea.com/sitemap.xml'), 'robots.txt references sitemap.xml');

console.log(`\n=== VALIDATION SUMMARY: ${passCount} Passed, ${failCount} Failed ===`);
if (failCount > 0) process.exit(1);
