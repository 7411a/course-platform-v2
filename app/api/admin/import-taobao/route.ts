import { NextRequest, NextResponse } from 'next/server';
import { JSDOM } from 'jsdom';

interface TaobaoProduct {
  title: string;
  price: string;
  images: string[];
  description: string;
  specs: Record<string, string>;
  shopName: string;
  soldCount: string;
}

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token || !token.includes('admin-jwt-token-')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { url } = await request.json();
    
    if (!url || !url.includes('taobao.com')) {
      return NextResponse.json({ 
        error: 'ກະລຸນາໃສ່ URL ຂອງສິນຄ້າຈາກ Taobao ທີ່ຖືກຕ້ອງ' 
      }, { status: 400 });
    }

    // Extract product ID from URL
    const productId = extractProductId(url);
    if (!productId) {
      return NextResponse.json({ 
        error: 'ບໍ່ສາມາດດຶງ ID ສິນຄ້າຈາກ URL ໄດ້' 
      }, { status: 400 });
    }

    // Fetch product data
    const productData = await fetchTaobaoProduct(url);
    
    if (!productData) {
      return NextResponse.json({ 
        error: 'ບໍ່ສາມາດດຶງຂໍ້ມູນສິນຄ້າໄດ້' 
      }, { status: 500 });
    }

    // Convert to our product format
    const product = convertToProduct(productData, productId);

    return NextResponse.json({ 
      success: true, 
      product: product,
  message: 'ດຶງຂໍ້ມູນສິນຄ້າຈາກ Taobao ສຳເລັດ'
    });

  } catch (error) {
    console.error('Taobao import error:', error);
    return NextResponse.json({ 
      error: 'ເກີດຂໍ້ຜິດພາດໃນການດຶງຂໍ້ມູນສິນຄ້າ' 
    }, { status: 500 });
  }
}

function extractProductId(url: string): string | null {
  try {
    // Extract ID from various Taobao URL patterns
    const patterns = [
      /id=(\d+)/,
      /item\.htm\?.*id=(\d+)/,
      /item\/(\d+)\.htm/,
      /detail\/(\d+)/
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) {
        return match[1];
      }
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchTaobaoProduct(url: string): Promise<TaobaoProduct | null> {
  try {
    // Use a proxy service to bypass CORS and anti-scraping
    const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
    
    const response = await fetch(proxyUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });

    if (!response.ok) {
      throw new Error('Failed to fetch page');
    }

    const data = await response.json();
    const html = data.contents;

    // Parse HTML
    const dom = new JSDOM(html);
    const document = dom.window.document;

    // Extract product information
    const product: TaobaoProduct = {
      title: extractTitle(document),
      price: extractPrice(document),
      images: extractImages(document),
      description: extractDescription(document),
      specs: extractSpecs(document),
      shopName: extractShopName(document),
      soldCount: extractSoldCount(document)
    };

    return product;
  } catch (error) {
    console.error('Error fetching Taobao product:', error);
    return null;
  }
}

function extractTitle(document: Document): string {
  const selectors = [
    '.tb-detail-hd h1',
    '.tb-main-title',
    '[data-spm="1000983"]',
    'h1',
    '.item-title'
  ];

  for (const selector of selectors) {
    const element = document.querySelector(selector);
    if (element?.textContent?.trim()) {
      return element.textContent.trim();
    }
  }
  return 'ສິນຄ້າຈາກ Taobao';
}

function extractPrice(document: Document): string {
  const selectors = [
    '.tb-rmb-num',
    '.price-current',
    '.price-now',
    '[class*="price"]',
    '.tm-price'
  ];

  for (const selector of selectors) {
    const element = document.querySelector(selector);
    if (element?.textContent?.trim()) {
      const priceText = element.textContent.trim();
      const price = priceText.match(/[\d,]+\.?\d*/);
      if (price) {
        return price[0];
      }
    }
  }
  return '0';
}

function extractImages(document: Document): string[] {
  const images: string[] = [];
  const selectors = [
    '.tb-booth .tb-pic img',
    '.J_ImgBooth img',
    '[id*="img"] img',
    '.item-pic img'
  ];

  for (const selector of selectors) {
    const elements = document.querySelectorAll(selector);
    elements.forEach(img => {
      const src = img.getAttribute('src') || img.getAttribute('data-src');
      if (src && !images.includes(src)) {
        // Convert relative URLs to absolute
        const imageUrl = src.startsWith('//') ? `https:${src}` : src;
        images.push(imageUrl);
      }
    });
  }

  return images.slice(0, 10); // Limit to 10 images
}

function extractDescription(document: Document): string {
  const selectors = [
    '.tb-detail-desc',
    '.item-desc',
    '[class*="desc"]',
    '.description'
  ];

  for (const selector of selectors) {
    const element = document.querySelector(selector);
    if (element?.textContent?.trim()) {
      return element.textContent.trim().substring(0, 1000); // Limit length
    }
  }
  return 'ສິນຄ້ານຳເຂົ້າຈາກ Taobao ຄຸນນະພາບດີ ລາຄາປະຫຍັດ';
}

function extractSpecs(document: Document): Record<string, string> {
  const specs: Record<string, string> = {};
  
  // Try to extract specifications
  const specElements = document.querySelectorAll('.tb-property-type, .tb-sku');
  specElements.forEach(element => {
    const label = element.querySelector('.tb-property-type-name, .tb-sku-name')?.textContent?.trim();
    const value = element.querySelector('.tb-property-type-value, .tb-sku-value')?.textContent?.trim();
    
    if (label && value) {
      specs[label] = value;
    }
  });

  return specs;
}

function extractShopName(document: Document): string {
  const selectors = [
    '.tb-shop-name',
    '.shop-name',
    '[class*="shop"]',
    '.seller-name'
  ];

  for (const selector of selectors) {
    const element = document.querySelector(selector);
    if (element?.textContent?.trim()) {
      return element.textContent.trim();
    }
  }
  return 'ຮ້ານຄ້າຈາກ Taobao';
}

function extractSoldCount(document: Document): string {
  const selectors = [
    '.tb-sold-out',
    '.sold-count',
    '[class*="sold"]'
  ];

  for (const selector of selectors) {
    const element = document.querySelector(selector);
    if (element?.textContent?.trim()) {
      return element.textContent.trim();
    }
  }
  return '0';
}

function convertToProduct(taobaoData: TaobaoProduct, productId: string) {
  // Convert CNY to THB (approximate rate)
  const cnyToThb = 5.2;
  const priceInCny = parseFloat(taobaoData.price.replace(/[^\d.]/g, '')) || 0;
  const priceInThb = Math.round(priceInCny * cnyToThb);

  return {
    id: `taobao-${productId}`,
    name: taobaoData.title,
    description: taobaoData.description,
    price: priceInThb,
    images: taobaoData.images,
  category: 'ສິນຄ້ານຳເຂົ້າ',
    brand: taobaoData.shopName,
    stock: 999,
    isActive: false, // Set to false by default for review
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    specifications: taobaoData.specs,
    originalPrice: `¥${taobaoData.price}`,
    soldCount: taobaoData.soldCount,
    source: 'taobao',
    sourceUrl: ''
  };
}
