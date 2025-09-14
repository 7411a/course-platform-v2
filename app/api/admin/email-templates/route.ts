import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { productionDb } from '@/lib/productionDb';

// Default email templates
const DEFAULT_TEMPLATES = {
  'registration': {
    subject: 'ຢືນຢັນການລົງທະບຽນຂອງທ່ານ',
    content: `ສະບາຍດີ {{name}},

ຍິນດີຕ້ອນຮັບສູ່ {{siteName}}!

ກະລຸນາຄລິກລິງ້ດ້ານລຸ່ມເພື່ອຢືນຢັນການລົງທະບຽນຂອງທ່ານ:
{{link}}

ຫາກທ່ານບໍ່ໄດ້ລົງທະບຽນບັນຊີນີ້ ກະລຸນາເພີກເຊີຍຕໍ່ອີເມລນີ້

ຂອບໃຈ,
ທີມ {{siteName}}`
  },
  'password-reset': {
    subject: 'ລີເຊັດລະຫັດຜ່ານຂອງທ່ານ',
    content: `ສະບາຍດີ {{name}},

ພວກເຮົາໄດ້ຮັບຄຳຂໍໃຫ້ລີເຊັດລະຫັດຜ່ານສຳລັບບັນຊີ {{email}}

ກະລຸນາຄລິກລິງ້ດ້ານລຸ່ມເພື່ອສ້າງລະຫັດຜ່ານໃໝ່:
{{link}}

ລິງ້ນີ້ຈະໝົດອາຍຸພາຍໃນ 1 ຊົ່ວໂມງ

ຫາກທ່ານບໍ່ໄດ້ຂໍລີເຊັດລະຫັດຜ່ານ ກະລຸນາເພີກເຊີຍຕໍ່ອີເມລນີ້

ຂອບໃຈ,
ທີມ {{siteName}}`
  },
  'order-notification': {
    subject: 'ໄດ້ຮັບຄຳສັ່ງຊື້ໃໝ່ #{{orderNumber}}',
    content: `ສະບາຍດີ {{name}},

ຂອບໃຈສຳລັບຄຳສັ່ງຊື້ຂອງທ່ານ!

ໝາຍເລກຄຳສັ່ງຊື້: {{orderNumber}}
ອີເມລ: {{email}}

ພວກເຮົາຈະດຳເນີນການປະມວນຜົນຄຳສັ່ງຊື້ຂອງທ່ານໃນໄວໆນີ້

ທ່ານສາມາດຕິດຕາມສະຖານະຄຳສັ່ງຊື້ໄດ້ທີ່: {{link}}

ຂອບໃຈ,
ທີມ {{siteName}}`
  }
};

// Load templates from MySQL
async function loadTemplates() {
  try {
    // Get templates from MySQL via productionDb
    const templates = await productionDb.readData('emailTemplates', DEFAULT_TEMPLATES);
    return templates;
  } catch (error) {
    console.error('Error loading email templates:', error);
    return DEFAULT_TEMPLATES;
  }
}

interface EmailTemplate {
  subject: string;
  content: string;
}

interface EmailTemplates {
  [key: string]: EmailTemplate;
}

// Save templates to MySQL
async function saveTemplates(templates: EmailTemplates): Promise<boolean> {
  try {
    await productionDb.writeData('emailTemplates', templates);
    return true;
  } catch (error) {
    console.error('Error saving email templates:', error);
    return false;
  }
}

export async function GET(request: NextRequest) {
  console.log('📧 Email templates GET request received');
  
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '') || request.cookies.get('token')?.value;
    console.log('🔐 Token present:', !!token);
    
    if (!token) {
      console.log('❌ No token provided');
      return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });
    }

    const payload = verifyToken(token);
    console.log('👤 Verified payload:', payload?.role);
    
    if (!payload || payload.role !== 'ADMIN') {
      console.log('❌ Invalid token or not admin role');
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 403 });
    }

    const url = new URL(request.url);
    const type = url.searchParams.get('type');
    console.log('📝 Requested template type:', type);
    
    const templates = await loadTemplates();
    console.log('📄 Loaded templates keys:', Object.keys(templates));
    
    if (type) {
      const template = templates[type];
      if (!template) {
        console.log('❌ Template not found:', type);
        return NextResponse.json({ error: 'ບໍ່ພົບເທມເພລດ' }, { status: 404 });
      }
      console.log('✅ Returning template for:', type);
      return NextResponse.json(template);
    }

    console.log('✅ Returning all templates');
    return NextResponse.json(templates);

  } catch (error) {
    console.error('❌ Error in GET email templates:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດໃນການໂຫຼດເທມເພລດອີເມລ' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  console.log('📧 Email templates POST request received');
  
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '') || request.cookies.get('token')?.value;
    console.log('🔐 Token present:', !!token);
    
    if (!token) {
      console.log('❌ No token provided');
      return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });
    }

    const payload = verifyToken(token);
    console.log('👤 Verified payload:', payload?.role);
    
    if (!payload || payload.role !== 'ADMIN') {
      console.log('❌ Invalid token or not admin role');
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 403 });
    }

    const { type, content, subject } = await request.json();
    console.log('📝 Saving template type:', type);
    
    if (!type || !content) {
      console.log('❌ Missing type or content');
      return NextResponse.json({ error: 'ຕ້ອງການປະເພດແລະເນື້ອຫາ' }, { status: 400 });
    }

    const templates = await loadTemplates();
    
    // Update the template
    templates[type] = {
      subject: subject || templates[type]?.subject || `ແມ່ແບບ ${type}`,
      content: content
    };
    
    const saved = await saveTemplates(templates);
    
    if (!saved) {
      console.log('❌ Failed to save templates');
      return NextResponse.json({ error: 'ບໍ່ສາມາດບັນທຶກເທມເພລດໄດ້' }, { status: 500 });
    }

    console.log('✅ Template saved successfully:', type);
    return NextResponse.json({ 
      message: 'ບັນທຶກເທມເພລດສຳເລັດແລ້ວ',
      template: templates[type]
    });

  } catch (error) {
    console.error('❌ Error in POST email templates:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດໃນການອັບເດດເທມເພລດອີເມລ' }, { status: 500 });
  }
}