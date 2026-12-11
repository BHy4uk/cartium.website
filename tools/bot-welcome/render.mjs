// Render the bot welcome animation (scene.html) to an MP4 for Telegram sendAnimation, plus a
// still for sendPhoto and for the animation's thumbnail. Needs Playwright with Chromium and ffmpeg.
//
//   node tools/bot-welcome/render.mjs [out-dir]     (default: docs/telegram)
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Playwright is not a site dependency: use the copy installed on the machine.
const { chromium } = createRequire(import.meta.url)('playwright');

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.argv[2] ?? 'docs/telegram');
const FPS = 30;
// Frames are shot at 2x and scaled down, so the status bar icons and small text stay sharp.
const SCALE = 2;
const DOWN = 'scale=1280:800:flags=lanczos';

mkdirSync(outDir, { recursive: true });
const frames = mkdtempSync(join(tmpdir(), 'bot-welcome-'));

// The scene reads the logo and screenshots from the repo; allow file:// fetches.
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: SCALE });
await page.goto(pathToFileURL(join(here, 'scene.html')).href);
await page.evaluate(() => document.fonts.ready);
await page.waitForFunction(() => document.querySelector('#brand')?.childElementCount > 0);
await page.evaluate(() => window.sceneReady);
// Loop length and the frame for the still come from the scene itself.
const { LOOP, STILL_AT } = await page.evaluate(() => ({ LOOP: window.LOOP, STILL_AT: window.STILL_AT }));

const total = FPS * LOOP;
for (let f = 0; f < total; f++) {
  await page.evaluate((t) => window.render(t), f / FPS);
  await page.screenshot({ path: join(frames, `f${String(f).padStart(4, '0')}.png`) });
}
await page.evaluate((t) => window.render(t), STILL_AT);
const stillRaw = join(frames, 'still.png');
await page.screenshot({ path: stillRaw });
await browser.close();

const still = join(outDir, 'bot-welcome.png');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', stillRaw, '-vf', DOWN, still]);

const video = join(outDir, 'bot-welcome.mp4');
execFileSync('ffmpeg', [
  '-y', '-loglevel', 'error',
  '-framerate', String(FPS),
  '-i', join(frames, 'f%04d.png'),
  '-vf', DOWN,
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '24',
  '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an',
  video,
]);
// The same loop at 640x360 for the bot's description picture in @BotFather (16:9).
const description = join(outDir, 'bot-description.mp4');
execFileSync('ffmpeg', [
  '-y', '-loglevel', 'error', '-i', video,
  '-vf', 'scale=640:400,crop=640:360:0:12',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '24',
  '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an',
  description,
]);
// Telegram wants the thumbnail as a JPEG of at most 320 px and 200 KB.
const thumb = join(outDir, 'bot-welcome-thumb.jpg');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', still, '-vf', 'scale=320:-2', '-q:v', '4', thumb]);
rmSync(frames, { recursive: true, force: true });

for (const file of [video, description, still, thumb]) {
  console.log(`${file}: ${Math.round(statSync(file).size / 1024)} KB`);
}
