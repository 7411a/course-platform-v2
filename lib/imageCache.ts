import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

const PUBLIC_UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads', 'products');

function getExtFromContentType(ct: string): string {
  const m = (ct || '').toLowerCase();
  if (m.includes('jpeg') || m.includes('jpg')) return '.jpg';
  if (m.includes('png')) return '.png';
  if (m.includes('webp')) return '.webp';
  if (m.includes('gif')) return '.gif';
  return '.img';
}

function isTaobaoHost(u: URL) {
  const h = u.hostname.toLowerCase();
  return h.includes('alicdn.com') || h.includes('taobao.com') || h.includes('tmall.com') || h.includes('tbcdn');
}

function stripQuery(u: string) {
  try { const url = new URL(u); url.search = ''; return url.toString(); } catch { return u.split('?')[0]; }
}

function hiResCandidates(raw: string): string[] {
  const out = new Set<string>();
  const src0 = raw.startsWith('//') ? `https:${raw}` : raw;
  const base = stripQuery(src0)
    .replace(/_Q\d+\.(jpg|png|webp)_.webp$/i, '.$1')
    .replace(/_(\d{2,4}x\d{2,4})(q\d+)?\.(jpg|png|webp)$/i, '.$3')
    .replace(/\.(jpg|jpeg|png)_.webp$/i, '.$1')
    .replace(/\.(jpg|jpeg|png)_\.webp$/i, '.$1')
    .replace(/_sum\.(jpg|png)$/i, '.$1')
    .replace(/_\d{2,4}x\d{2,4}(q\d+)?\.(jpg|png|webp)$/i, '.$1');

  // 1) Cleaned original (no resize suffixes, no webp wrappers)
  out.add(base);
  // 2) Try explicit 800x800 jpg
  out.add(base.replace(/\.(jpg|jpeg|png|webp)$/i, '_800x800.jpg'));
  // 3) Try webp high quality wrapper if domain prefers webp
  out.add(base.replace(/\.(jpg|jpeg|png|webp)$/i, '_800x800.jpg_.webp'));
  // 4) Original as last resort
  out.add(src0);
  return Array.from(out);
}

export async function fetchAndCacheTaobaoImages(urls: string[], max: number = 8): Promise<string[]> {
  const out: string[] = [];
  try {
    await fs.mkdir(PUBLIC_UPLOAD_DIR, { recursive: true });
  } catch {}

  for (const url of urls.slice(0, max)) {
    try {
      const candidates = hiResCandidates(url);
      let savedLocal: string | null = null;
      for (const c of candidates) {
        let u: URL;
        try { u = new URL(c); } catch { continue; }
        if (!/^https?:/i.test(u.protocol)) continue;
        const isTarget = isTaobaoHost(u);
        const resp = await fetch(u.toString(), {
          headers: isTarget ? {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122 Safari/537.36',
            'Referer': 'https://item.taobao.com/',
            'Accept': 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
            'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8'
          } : undefined,
          cache: 'no-store'
        } as any);
        if (!resp.ok) continue;
        const ct = (resp.headers.get('content-type') || '').toLowerCase();
        if (!ct.startsWith('image/')) continue;
        const buf = Buffer.from(await resp.arrayBuffer());
        if (buf.length < 1000 && candidates.indexOf(c) < candidates.length - 1) {
          // likely a tiny thumb or placeholder; try next candidate
          continue;
        }
        const hash = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 16);
        const ext = getExtFromContentType(ct);
        const filename = `${Date.now()}-${hash}${ext}`;
        const filePath = path.join(PUBLIC_UPLOAD_DIR, filename);
        await fs.writeFile(filePath, buf);
        savedLocal = `/uploads/products/${filename}`;
        break;
      }
      out.push(savedLocal || url);
    } catch {
      out.push(url);
    }
  }

  // If fewer than original, append any remaining originals
  if (urls.length > max) {
    out.push(...urls.slice(max));
  }
  return out;
}
