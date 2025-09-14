import { NextRequest, NextResponse } from 'next/server';
import { productionDb } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';

// Interface for Cart Item
interface CartItem {
  id: string;
  userId: string;
  productId: string;
  quantity: number;
  createdAt: string;
}

// Interface for Product
interface Product {
  id: string;
  name: string;
  title: string;
  description?: string;
  price: number;
  currency: string;
  status: 'ACTIVE' | 'INACTIVE';
  images?: string[];
  stock?: number;
  category?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// Get user from token
async function getUserFromToken(request: NextRequest) {
  // Try to get token from Authorization header first (localStorage)
  let token = request.headers.get('authorization')?.replace('Bearer ', '');
  
  // If not found, try cookies
  if (!token) {
    const cookieStore = await cookies();
    token = cookieStore.get('token')?.value;
  }

  if (!token) {
    return null;
  }

  try {
    // For production - verify real JWT
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-super-secret-key-for-course-platform-2024') as any;
    return { userId: decoded.userId, role: decoded.role };
  } catch {
    // In development mode, accept any valid-looking token
    if (process.env.NODE_ENV === 'development' && token.length > 10) {
      return {
        userId: 'dev-user-id',
        role: 'USER'
      };
    }
    return null;
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromToken(request);
    
    console.log('🛒 GET Cart API - User:', user);
    
    if (!user) {
      return NextResponse.json(
        { error: 'ກະລຸນາເຂົ້າສູ່ລະບົບ' },
        { status: 401 }
      );
    }

    // Get cart items and products
    const [cartItems, products] = await Promise.all([
      productionDb.readData<CartItem[]>('cart', []),
      productionDb.readData<Product[]>('products', [])
    ]);

    console.log('🛒 All cart items from DB:', cartItems.length);
    console.log('🛒 Available products:', products.length);

    // Filter cart items for this user and add product details
    const userCartItems = cartItems
      .filter(item => item.userId === user.userId)
      .map(item => {
        const product = products.find(p => p.id === item.productId);
        console.log(`🛒 Processing item ${item.productId}:`, product ? 'found' : 'not found');
        return {
          ...item,
          product: product ? {
            id: product.id,
            name: product.name || product.title,
            images: product.images || [],
            price: product.price,
            stock: product.stock || 100,
            status: product.status || 'ACTIVE',
          } : null
        };
      })
      .filter(item => item.product && item.product.status === 'ACTIVE')
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    console.log('🛒 User cart items after filtering:', userCartItems.length);

    // Calculate totals
    const subtotal = userCartItems.reduce((sum: number, item: any) => {
      return sum + (item.product.price * item.quantity);
    }, 0);

    const totalItems = userCartItems.reduce((sum: number, item: any) => sum + item.quantity, 0);

    const response = {
      items: userCartItems,
      summary: {
        totalItems,
        subtotal,
        shipping: 0, // Calculate shipping logic here
        tax: subtotal * 0.07, // 7% VAT
        total: subtotal + (subtotal * 0.07),
      },
      count: userCartItems.length
    };

    console.log('🛒 Final response count:', response.count);

    return NextResponse.json(response);
  } catch (error) {
    console.error('Error fetching cart:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການດຶງຂໍ້ມູນຕະກຮ້າ' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromToken(request);
    
    console.log('🛒 POST Cart API - User:', user);
    
    if (!user) {
      return NextResponse.json(
        { error: 'ກະລຸນາເຂົ້າສູ່ລະບົບ' },
        { status: 401 }
      );
    }

    const { productId, quantity = 1 } = await request.json();
    console.log('🛒 Adding to cart:', { productId, quantity });

    if (!productId) {
      return NextResponse.json(
        { error: 'ຂໍ້ມູນບໍ່ຄົບຖ້ວນ' },
        { status: 400 }
      );
    }

    // Get products and cart items
    const [products, cartItems] = await Promise.all([
      productionDb.readData<Product[]>('products', []),
      productionDb.readData<CartItem[]>('cart', [])
    ]);

    console.log('🛒 Current cart items count:', cartItems.length);
    console.log('🛒 Available products:', products.length);

    // Check if product exists and is available
    const product = products.find(p => p.id === productId);

    if (!product) {
      console.log('🛒 Product not found:', productId);
      return NextResponse.json(
        { error: 'ບໍ່ພົບສິນຄ້າທີ່ຕ້ອງການ' },
        { status: 404 }
      );
    }

    console.log('🛒 Product found:', product.name || product.title);

    if (product.status !== 'ACTIVE') {
      return NextResponse.json(
        { error: 'ສິນຄ້ານີ້ບໍ່ສາມາດສັ່ງຊື້ໄດ້' },
        { status: 400 }
      );
    }

    const productStock = product.stock || 100; // Default stock
    if (productStock < quantity) {
      return NextResponse.json(
        { error: 'ສິນຄ້າບໍ່ພຽງພໍ' },
        { status: 400 }
      );
    }

    // Check if item already in cart
    const existingCartItemIndex = cartItems.findIndex(
      item => item.userId === user.userId && item.productId === productId
    );

    console.log('🛒 Existing cart item index:', existingCartItemIndex);

    if (existingCartItemIndex !== -1) {
      // Update quantity
      const existingCartItem = cartItems[existingCartItemIndex];
      const newQuantity = existingCartItem.quantity + quantity;
      
      console.log('🛒 Updating quantity:', existingCartItem.quantity, '->', newQuantity);
      
      if (newQuantity > productStock) {
        return NextResponse.json(
          { error: 'ສິນຄ້າບໍ່ພຽງພໍ' },
          { status: 400 }
        );
      }

      // Update cart item
      cartItems[existingCartItemIndex].quantity = newQuantity;
      await productionDb.writeData('cart', cartItems);

      const updatedCartItem = {
        ...cartItems[existingCartItemIndex],
        product: {
          id: product.id,
          name: product.name || product.title,
          images: product.images || [],
          price: product.price,
          stock: productStock,
        },
      };

      return NextResponse.json({ cartItem: updatedCartItem });
    } else {
      // Create new cart item
      const newCartItem: CartItem = {
        id: productionDb.generateId(),
        userId: user.userId,
        productId,
        quantity,
        createdAt: new Date().toISOString(),
      };

      cartItems.push(newCartItem);
      await productionDb.writeData('cart', cartItems);

      const cartItemWithProduct = {
        ...newCartItem,
        product: {
          id: product.id,
          name: product.name || product.title,
          images: product.images || [],
          price: product.price,
          stock: productStock,
        },
      };

      return NextResponse.json({ cartItem: cartItemWithProduct }, { status: 201 });
    }

  } catch (error) {
    console.error('Error adding to cart:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການເພີ່ມສິນຄ້າລົງຕະກຮ້າ' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getUserFromToken(request);
    
    if (!user) {
      return NextResponse.json(
        { error: 'ກະລຸນາເຂົ້າສູ່ລະບົບ' },
        { status: 401 }
      );
    }

    const { productId, quantity } = await request.json();

    if (!productId || quantity < 0) {
      return NextResponse.json(
        { error: 'ຂໍ້ມູນບໍ່ຖືກຕ້ອງ' },
        { status: 400 }
      );
    }

    // Get cart items and products
    const [cartItems, products] = await Promise.all([
      productionDb.readData<CartItem[]>('cart', []),
      productionDb.readData<Product[]>('products', [])
    ]);

    const cartItemIndex = cartItems.findIndex(
      item => item.userId === user.userId && item.productId === productId
    );

    if (cartItemIndex === -1) {
      return NextResponse.json(
        { error: 'ບໍ່ພົບສິນຄ້າໃນຕະກຮ້າ' },
        { status: 404 }
      );
    }

    // If quantity is 0, remove item
    if (quantity === 0) {
      cartItems.splice(cartItemIndex, 1);
      await productionDb.writeData('cart', cartItems);
      return NextResponse.json({ message: 'ລຶບສິນຄ້າອອກຈາກຕະກຮ້າແລ້ວ' });
    }

    // Check product stock
    const product = products.find(p => p.id === productId);
    const productStock = product?.stock || 100;

    if (!product || quantity > productStock) {
      return NextResponse.json(
        { error: 'ສິນຄ້າບໍ່ພຽງພໍ' },
        { status: 400 }
      );
    }

    // Update quantity
    cartItems[cartItemIndex].quantity = quantity;
    await productionDb.writeData('cart', cartItems);

    const updatedCartItem = {
      ...cartItems[cartItemIndex],
      product: {
        id: product.id,
        name: product.name || product.title,
        images: product.images || [],
        price: product.price,
        stock: productStock,
      },
    };

    return NextResponse.json({ cartItem: updatedCartItem });

  } catch (error) {
    console.error('Error updating cart:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການອັບເດດຕະກຮ້າ' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getUserFromToken(request);
    
    if (!user) {
      return NextResponse.json(
        { error: 'ກະລຸນາເຂົ້າສູ່ລະບົບ' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('productId');

    // Get cart items
    const cartItems = await productionDb.readData<CartItem[]>('cart', []);

    if (productId) {
      // Remove specific item
      const filteredCartItems = cartItems.filter(
        item => !(item.userId === user.userId && item.productId === productId)
      );
      
      await productionDb.writeData('cart', filteredCartItems);
      return NextResponse.json({ message: 'ລຶບສິນຄ້າອອກຈາກຕະກຮ້າແລ້ວ' });
    } else {
      // Clear all items for this user
      const filteredCartItems = cartItems.filter(item => item.userId !== user.userId);
      
      await productionDb.writeData('cart', filteredCartItems);
      return NextResponse.json({ message: 'ລ້າງຕະກຮ້າສິນຄ້າແລ້ວ' });
    }

  } catch (error) {
    console.error('Error removing from cart:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການລຶບສິນຄ້າຈາກຕະກຮ້າ' },
      { status: 500 }
    );
  }
}
