import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

/**
 * Writes dist/sw.js after the build: a service worker that precaches every
 * built file so the whole site (all labs) works with no network connection.
 * The cache name is a hash of the build, so a new deploy replaces the old cache.
 */
function offlineServiceWorker(): Plugin {
  let outDir = 'dist';
  return {
    name: 'netlab-offline-sw',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const files: string[] = [];
      const walk = (dir: string) => {
        for (const name of readdirSync(dir)) {
          const path = join(dir, name);
          if (statSync(path).isDirectory()) walk(path);
          else files.push(relative(outDir, path).split('\\').join('/'));
        }
      };
      walk(outDir);
      const assets = files.filter((f) => f !== 'sw.js' && f !== 'config.json').sort();
      const hash = createHash('sha256');
      for (const f of assets) {
        hash.update(f);
        hash.update(readFileSync(join(outDir, f)));
      }
      const version = hash.digest('hex').slice(0, 12);
      const template = readFileSync(resolve(import.meta.dirname, "sw/sw-template.js"), 'utf8');
      const sw = template
        .replace('__VERSION__', version)
        .replace('__ASSETS__', JSON.stringify(['./', ...assets.map((a) => './' + a)], null, 2));
      writeFileSync(join(outDir, 'sw.js'), sw);
      console.log(`[netlab] sw.js written: ${assets.length} files precached, version ${version}`);
    },
  };
}

/**
 * Copy edit mode (dev server only): the page posts edited lesson text to
 * /__copy-edit/source and /__copy-edit/save, and src/dev/copyEditServer.ts
 * writes it into the lab's source file. See src/ui/copyEdit.tsx.
 */
function copyEdit(): Plugin {
  return {
    name: 'netlab-copy-edit',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__copy-edit', async (req, res) => {
        const reply = (status: number, body: object) => {
          res.statusCode = status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(body));
        };
        // It writes files, so only from this computer, even when the dev server is shared with --host.
        if (!/^(::1|127\.|::ffff:127\.)/.test(req.socket.remoteAddress ?? '')) return reply(403, { error: 'Copy edits only work on the computer running the dev server.' });
        if (req.method !== 'POST') return reply(405, { error: 'POST only' });
        // And only from this site's own pages: another site open in the same browser could
        // post here too. A JSON body forces the browser to ask first, and the Origin must match.
        const origin = req.headers.origin;
        if (!/^application\/json\b/.test(req.headers['content-type'] ?? '') || (origin !== undefined && origin.replace(/^https?:\/\//, '') !== req.headers.host)) {
          return reply(403, { error: 'Copy edits only come from the NetLab dev site.' });
        }
        let raw = '';
        for await (const chunk of req) raw += chunk;
        try {
          const mod = (await server.ssrLoadModule('/src/dev/copyEditServer.ts')) as { handle: (root: string, action: string, raw: string) => { status: number; body: object } };
          const r = mod.handle(server.config.root, (req.url ?? '').replace(/^\/|\?.*$/g, ''), raw);
          reply(r.status, r.body);
        } catch (e) {
          reply(500, { error: `Copy edit failed: ${(e as Error).message}` });
        }
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [preact(), offlineServiceWorker(), copyEdit()],
  build: {
    // Oldest browsers NetLab supports: Safari 14.1 (2021) and Chrome, Edge, and Firefox of the same age.
    target: ['es2020', 'safari14', 'chrome87', 'edge88', 'firefox78'],
    cssTarget: ['safari14', 'chrome87', 'edge88', 'firefox78'],
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // The walkthrough test finds every lab's answer key with import.meta.glob.
    // Vitest's on-disk module cache doesn't notice new files matching a glob,
    // so a newly added lab would be skipped. The suite is fast without it.
    fsModuleCache: false,
  },
} as any);
