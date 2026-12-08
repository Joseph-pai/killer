import { nativeImage, net, protocol } from 'electron';
import { pathToFileURL } from 'url';

const MAX_THUMB_CACHE = 200;
const thumbCache = new Map<string, Buffer>();

export function registerMediaSchemePrivileges(): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: 'app-media',
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        stream: true
      }
    }
  ]);
}

export function registerMediaProtocolHandler(): void {
  protocol.handle('app-media', async (request) => {
    try {
      const parsed = new URL(request.url);
      const filePath = parsed.searchParams.get('path');
      if (!filePath) {
        return new Response('Missing path parameter', { status: 400 });
      }

      const thumbParam = parsed.searchParams.get('thumb');
      if (thumbParam) {
        const size = Math.min(Math.max(Number(thumbParam) || 240, 64), 600);
        const cacheKey = `${filePath}::${size}`;
        const cached = thumbCache.get(cacheKey);
        if (cached) {
          return new Response(new Uint8Array(cached), {
            headers: { 'Content-Type': 'image/png', 'Cache-Control': 'max-age=3600' }
          });
        }

        try {
          const img = await nativeImage.createThumbnailFromPath(filePath, { width: size, height: size });
          if (!img.isEmpty()) {
            const png = img.toPNG();
            if (thumbCache.size >= MAX_THUMB_CACHE) {
              const firstKey = thumbCache.keys().next().value;
              if (firstKey) thumbCache.delete(firstKey);
            }
            thumbCache.set(cacheKey, png);
            return new Response(new Uint8Array(png), {
              headers: { 'Content-Type': 'image/png', 'Cache-Control': 'max-age=3600' }
            });
          }
        } catch {
          // Fallback to original file stream if OS thumbnailer doesn't support format
        }
      }

      return net.fetch(pathToFileURL(filePath).toString());
    } catch {
      return new Response('Failed to load media', { status: 500 });
    }
  });
}
