import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { chromium } from 'playwright';

export const runtime = 'nodejs';
// Force recompilation

function verifyToken(token: string) {
  try {
    const secret = process.env.JWT_SECRET || 'your-secret-key';
    return jwt.verify(token, secret) as any;
  } catch (error) {
    console.error('Token verification failed:', error, 'Token:', token?.substring(0, 20) + '...');
    throw new Error('Invalid token');
  }
}

function isAllowedHost(hostname: string) {
  const h = hostname.toLowerCase();
  // Allow Taobao/Tmall main and subdomains, including Hong Kong, mobile, and short links (.tb.cn)
  return (
    h === 'taobao.com' ||
    h === 'tmall.com' ||
    h.endsWith('.taobao.com') ||
    h.endsWith('.tmall.com') ||
    h.endsWith('.tmall.hk') ||
    h.endsWith('.tb.cn') // e.tb.cn, m.tb.cn, etc. (short links that redirect)
  );
}

// Map title/brand keywords to category and tags for your store domain
function mapToCategoryAndTags(title: string, brand: string) {
  const t = (title || '').toLowerCase();
  const b = (brand || '').toLowerCase();

  const kw = {
    speakers: ['speaker', 'speakers', 'ລຳໂພງ', '喇叭', '高音', '中低音', '同轴', '分体'] as const,
    amp: ['amplifier', 'amp', 'ເພົາເວີ', '功放', '后级'] as const,
    sub: ['subwoofer', 'sub', 'ຊັບ', '低音炮', '低音'] as const,
    headunit: ['head unit', 'ເຄື່ອງເລ່ນ', '主机', '中控屏', 'carplay', 'android auto'] as const,
    dashcam: ['dashcam', 'ກ້ອງໜ້າ', '行车记录仪'] as const,
    wiring: ['wire', 'ສາຍ', 'ສາຍລຳໂພງ', 'ສາຍສັນຍານ', '线', '线束', 'rca'] as const,
    install: ['mount', 'ຂາ', 'ກອບ', '固定', '支架', '安装', '隔音'] as const,
    tools: ['tool', 'ເຄື່ອງມື', '撬棒', '扳手', '工具'] as const,
    accessory: ['accessory', 'ອຸປະກອນເສີມ', '饰品', '贴纸', '防尘'] as const,
    spare: ['ອະໄຫຼ່', '备件', '配件'] as const,
    electronic: ['electronic', 'electronics', 'ເອເລັກ', '电路', '元件', 'pcb', '电容', '电阻', 'mosfet'] as const,
  };

  const inAny = (keys: readonly string[]) => (keys as readonly string[]).some(k => t.includes(k));

  // Always map to the shop's requested category
  const category = 'ອະໄຫຼ່ ເອເລັກໂທນິກ';

  // Build tags: base tags + detected keywords + brand + tokens
  const tags = new Set<string>(['ອະໄຫຼ່', 'ເອເລັກໂທນິກ']);
  (Object.entries(kw) as Array<[string, readonly string[]]>).forEach(([key, words]) => {
    if (inAny(words)) tags.add(key);
  });
  if (b) tags.add(brand);
  (title || '')
    .split(/[\s\-_/|【】\[\]（）()]+/)
    .map(x => x.trim())
    .filter(x => x && x.length >= 2 && x.length <= 20)
    .slice(0, 8)
    .forEach(x => tags.add(x));

  const tagList = Array.from(tags).slice(0, 12);

  return { category, tags: tagList };
}

export async function POST(request: NextRequest) {
  try {
    // Auth: admin only
    const token = request.headers.get('authorization')?.replace('Bearer ', '') || request.cookies.get('token')?.value;
    console.log('Taobao scraper auth check - token present:', !!token, 'token preview:', token?.substring(0, 20) + '...');
    if (!token) return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });
    
    let payload;
    try {
      payload = verifyToken(token);
    } catch (e) {
      console.error('Taobao scraper token verification failed:', e);
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }
    
    if (payload.role !== 'ADMIN') return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 403 });

    const { url } = await request.json();
    if (!url) return NextResponse.json({ error: 'ຕ້ອງມີ url' }, { status: 400 });

    let parsed: URL;
    try { parsed = new URL(url); } catch { return NextResponse.json({ error: 'URL ບໍ່ຖືກຕ້ອງ' }, { status: 400 }); }

    const browser = await chromium.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-dev-shm-usage',
        '--disable-blink-features=AutomationControlled'
      ]
    });
    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      locale: 'zh-CN',
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122 Safari/537.36',
      extraHTTPHeaders: {
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8'
      }
    });
    const page = await context.newPage();

  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
    // After redirects, try to ensure we land on a Taobao/Tmall page
    let finalUrl = page.url();
    let finalHost = new URL(finalUrl).hostname;
    if (!isAllowedHost(finalHost)) {
      // Try meta og:url or canonical
      const hintedUrl = await page.evaluate(() => {
        const og = document.querySelector('meta[property="og:url"]')?.getAttribute('content') || '';
        const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '';
        return og || canonical;
      });
      try {
        if (hintedUrl) {
          const h = new URL(hintedUrl);
          if (isAllowedHost(h.hostname)) {
            await page.goto(hintedUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
            await page.waitForTimeout(1000);
            finalUrl = page.url();
            finalHost = new URL(finalUrl).hostname;
          }
        }
      } catch {}
      // As a last resort, wait briefly for any JS redirect to Taobao/Tmall
    if (!isAllowedHost(finalHost)) {
        try {
      await page.waitForURL(/taobao|tmall/i, { timeout: 6000 });
          finalUrl = page.url();
          finalHost = new URL(finalUrl).hostname;
        } catch {}
      }
      // Still not allowed? We'll attempt to scrape; if nothing is found, we will error later.
    }
    // small waits for dynamic content
    await page.waitForTimeout(3000); // ເພີ່ມເວລາລໍສຳລັບ dynamic content
    try {
      await page.waitForSelector('h1#J_Title, #J_Title > h3, h1.tb-main-title, h1[itemprop=name], .tb-main-title, .tb-property, .tm-price', { timeout: 8000 });
    } catch {}
    
    // Wait specifically for images to load
    try {
      await page.waitForSelector('#J_ImgBooth img, .tb-booth img, .tb-gallery img, #J_UlThumb img, .tb-thumb img', { timeout: 5000 });
    } catch {}
    
    // Additional wait for image lazy loading
    await page.waitForTimeout(2000);

  const scraped = await page.evaluate(() => {
      const text = (sel: string) => document.querySelector<HTMLElement>(sel)?.textContent?.trim() || '';
      const attr = (sel: string, a: string) => document.querySelector(sel)?.getAttribute(a) || '';
      
      // Debug info to return
      const debugInfo: any = {};

      const titleCandidates = [
        'h1#J_Title',
        '#J_Title > h3',
        'h1.tb-main-title',
        'h1[itemprop=name]',
        '.tb-main-title',
      ];
      let title = '';
      for (const s of titleCandidates) { const t = text(s); if (t) { title = t; break; } }
      if (!title) {
        const metaTitle = attr('meta[property="og:title"]', 'content');
        title = metaTitle || (document.title || '').replace(/-淘宝网.*$/,'').replace(/-tmall.*$/i,'').trim();
      }

      // price
      let price = '';
      const priceSelectors = ['.tm-price', '.tb-rmb-num', '#J_StrPrice .tb-rmb-num', '.price .amount', '.price', 'meta[property="og:price:amount"]'];
      for (const s of priceSelectors) { const p = text(s); if (p) { price = p; break; } }
      if (!price) price = attr('meta[property="og:price:amount"]', 'content') || '';

      // brand: try attributes list
      let brand = '';
      const attrItems = Array.from(document.querySelectorAll('.attributes .attr-list li, #J_AttrUL li')) as HTMLElement[];
      for (const li of attrItems) {
        const t = (li.textContent || '').trim();
        if (/品牌|Brand/i.test(t)) {
          brand = t.replace(/.*?:\s*/, '');
          break;
        }
      }

      // Focus on product images only - specific selectors for Taobao product images
      const productImgSelectors = [
        // Primary product image containers
        '#J_ImgBooth img',
        '.tb-booth img', 
        '.tb-gallery img',
        '#J_UlThumb img',
        '.tb-thumb img',
        
        // Main product photo areas
        '.tb-pic img',
        '.item-img img',
        '.main-image img',
        '.product-img img',
        
        // Taobao specific image galleries
        '.tm-clear img',
        '.gallery img',
        '.tb-slide img',
        '.preview-img img'
      ];

      debugInfo.selectorResults = [];
      
      const imgs = productImgSelectors.flatMap(selector => {
        const elements = Array.from(document.querySelectorAll<HTMLImageElement>(selector));
        debugInfo.selectorResults.push({ selector, count: elements.length });
        return elements;
      })
        .map((img) => {
          // Get image src from various attributes
          const src = img.getAttribute('src') || 
                     (img as any).src || 
                     img.getAttribute('data-ks-lazyload') || 
                     img.getAttribute('data-src') ||
                     img.getAttribute('data-lazy') ||
                     img.getAttribute('data-original') ||
                     img.getAttribute('data-img') || '';
          
          return src;
        })
        .filter(Boolean);

      // If no images found with specific selectors, try all images with relaxed filtering
      if (imgs.length === 0) {
        debugInfo.fallbackToAllImages = true;
        const allImages = Array.from(document.querySelectorAll<HTMLImageElement>('img'))
          .map((img) => {
            const src = img.getAttribute('src') || 
                       (img as any).src || 
                       img.getAttribute('data-ks-lazyload') || 
                       img.getAttribute('data-src') ||
                       img.getAttribute('data-lazy') ||
                       img.getAttribute('data-original') ||
                       img.getAttribute('data-img') || '';
            return src;
          })
          .filter(Boolean)
          .filter((src) => {
            // Relaxed filtering - just exclude obvious non-product images
            const lowSrc = src.toLowerCase();
            return !lowSrc.includes('icon') &&
                   !lowSrc.includes('logo') &&
                   !lowSrc.includes('button') &&
                   !lowSrc.includes('arrow') &&
                   !lowSrc.includes('placeholder') && 
                   !lowSrc.includes('loading') && 
                   !lowSrc.includes('blank') &&
                   !lowSrc.includes('spacer') &&
                   !lowSrc.includes('_.gif') &&
                   !lowSrc.includes('1x1') &&
                   src.length > 20; // Allow shorter URLs
          });
        
        debugInfo.allImagesFound = allImages.length;
        imgs.push(...allImages);
      } else {
        // Apply strict filtering only when we have specific selector matches
        const filteredImgs = imgs.filter((src) => {
          // Strict filtering for product images only
          const lowSrc = src.toLowerCase();
          
          // Must contain CDN domains for Taobao images
          const hasValidDomain = lowSrc.includes('taobaocdn') || 
                                 lowSrc.includes('alicdn') || 
                                 lowSrc.includes('alibaba') ||
                                 lowSrc.includes('tmall');
          
          // Exclude obvious non-product images
          const isNotIcon = !lowSrc.includes('icon') &&
                           !lowSrc.includes('logo') &&
                           !lowSrc.includes('button') &&
                           !lowSrc.includes('arrow') &&
                           !lowSrc.includes('placeholder') && 
                           !lowSrc.includes('loading') && 
                           !lowSrc.includes('blank') &&
                           !lowSrc.includes('spacer') &&
                           !lowSrc.includes('_.gif') &&
                           !lowSrc.includes('1x1') &&
                           src.length > 30; // Product image URLs are typically longer
          
          const isValid = hasValidDomain && isNotIcon;
          return isValid;
        });
        
        imgs.length = 0; // Clear array
        imgs.push(...filteredImgs);
      }
      
      // Apply image transformations
      const transformedImgs = imgs
        .map((src) => (src.startsWith('//') ? `https:${src}` : src))
        .map((src) => {
          // Upgrade image quality: replace _160x160 with larger sizes
          return src.replace(/_\d+x\d+/g, '_800x800')
                   .replace(/\.webp(\?|$)/, '.jpg$1'); // Convert webp to jpg for better compatibility
        });
      
      const ogImg = document.querySelector('meta[property="og:image"]')?.getAttribute('content') || '';
      if (ogImg) {
        const cleanOgImg = ogImg.startsWith('//') ? `https:${ogImg}` : ogImg;
        transformedImgs.unshift(cleanOgImg);
      }

      // Try detail description images with better filtering
      const descImgs = Array.from(document.querySelectorAll<HTMLImageElement>('#desc img, .desc img, .content img, .detail img, .tb-detail img'))
        .map((img) => (img.getAttribute('src') || (img as any).src || img.getAttribute('data-ks-lazyload') || img.getAttribute('data-src') || ''))
        .filter(Boolean)
        .filter((src) => {
          const lowSrc = src.toLowerCase();
          return !lowSrc.includes('spacer') && 
                 !lowSrc.includes('_.gif') && 
                 !lowSrc.includes('blank') &&
                 src.length > 20; // Filter out very short URLs that are likely placeholders
        })
        .map((src) => (src.startsWith('//') ? `https:${src}` : src))
        .slice(0, 5); // Limit detail images to 5 to avoid too many
      
      transformedImgs.push(...descImgs);

      const finalImages = Array.from(new Set(transformedImgs.filter(Boolean))).slice(0, 15);
      
      // Debug: Record what we found
      debugInfo.totalImgElements = document.querySelectorAll('img').length;
      debugInfo.finalImageCount = finalImages.length;
      debugInfo.sampleImages = finalImages.slice(0, 3);

      return {
        title,
        priceRaw: price,
        brand,
        images: finalImages, // Use the final filtered images
        description: '',
        imageCount: finalImages.length, // Use correct count
        debugInfo, // Include debug information
      };
    });

    await browser.close();

    const priceNum = Number(String(scraped.priceRaw).replace(/[\s,￥元¥₫₭THB]|CNY/gi, '').replace(/[^\d.]/g, '')) || 0;

    console.log('🔍 Debug Info:', JSON.stringify(scraped.debugInfo, null, 2));
    console.log('Taobao scraper results:', {
      title: scraped.title?.substring(0, 50) + '...',
      imageCount: scraped.images?.length || 0,
      firstImage: scraped.images?.[0]?.substring(0, 80) + '...',
      price: priceNum,
      brand: scraped.brand
    });

    if (!scraped.title && (!scraped.images || scraped.images.length === 0)) {
      return NextResponse.json({ error: 'ດຶງຂໍ້ມູນບໍ່ໄດ້', detail: { resolvedUrl: finalUrl, resolvedHost: finalHost } }, { status: 400 });
    }

    // Auto map
    const { category, tags } = mapToCategoryAndTags(scraped.title, scraped.brand);

    return NextResponse.json({
      product: {
        name: scraped.title || 'ບໍ່ພົບຊື່ສິນຄ້າ',
        description: scraped.description || '',
        price: priceNum,
        comparePrice: undefined,
        category, // auto-mapped
        brand: scraped.brand || '',
        stock: 0,
        images: scraped.images || [],
        sku: undefined,
        tags, // auto-generated
        featured: false,
      },
      meta: { source: 'taobao', url, resolvedUrl: finalUrl, resolvedHost: finalHost },
    });
  } catch (error) {
    console.error('Error scraping Taobao:', error);
    return NextResponse.json({ error: 'ດຶງຂໍ້ມູນບໍ່ໄດ້' }, { status: 500 });
  }
}
