import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';

export const scriptRouter = Router();

let cachedScript: string | null = null;

function getMinifiedScript(): string {
  if (cachedScript) return cachedScript;
  
  try {
    const scriptPath = path.join(__dirname, '..', 'public', 'lp.js');
    const rawScript = fs.readFileSync(scriptPath, 'utf8');
    
    // Simple robust minification to fit under 2KB without breaking ES5 syntax
    cachedScript = rawScript
      .replace(/\/\*[\s\S]*?\*\/|([^\\:]|^)\/\/.*$/gm, '$1') // Remove comments
      .replace(/^\s+|\s+$/gm, '') // Remove leading/trailing whitespace
      .replace(/\n/g, ' ') // Replace newlines with spaces
      .replace(/\s{2,}/g, ' ') // Collapse multiple spaces
      .replace(/\s*([=+\-*/<>!&|{};:,()])\s*/g, '$1'); // Remove spaces around operators
      
    return cachedScript;
  } catch (error) {
    console.error('Failed to load tracking script:', error);
    return '';
  }
}

scriptRouter.get('/lp.js', (req: Request, res: Response) => {
  const scriptContent = getMinifiedScript();
  
  if (!scriptContent) {
    return res.status(500).send('Script unavailable');
  }

  res.setHeader('Content-Type', 'application/javascript');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.send(scriptContent);
});
