import { NextResponse } from 'next/server';
import * as fs from 'fs';
import * as path from 'path';

export async function GET() {
  try {
    // Load data from JSON file
    const jsonPath = path.join(process.cwd(), 'data', 'homepage.json');
    const jsonData = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    
    return NextResponse.json(jsonData, { status: 200 });
  } catch (error) {
    console.error('Homepage API error:', error);
    
    // Return default data if JSON file fails
    const defaultData = {
      hero: {
        title: "ສູນກາງການຮຽນຮູ້ທີ່ທັນສະໄໝ",
        titleHighlights: {
          highlight1: "ສູນກາງ",
          highlight1Color: "text-primary-600",
          highlight2: "ທັນສະໄໝ",
          highlight2Color: "text-accent-500"
        },
        subtitle: "ຄົ້ນພົບຄອດສ໌ການຮຽນຮູ້ທີ່ມີຄຸນນະພາບສູງ ພັດທະນາທັກສະ ແລະ ປ່ຽນແປງອະນາຄົດຂອງທ່ານໃຫ້ດີຂຶ້ນ",
        buttons: {
          primary: {
            text: "ເລີ່ມຮຽນຮູ້",
            link: "/courses",
            color: "primary"
          },
          secondary: {
            text: "ເບິ່ງຄອດສ໌",
            link: "/courses/search"
          }
        }
      },
      featuredSection: {
        title: "ຄອດສ໌ແນະນຳ",
        items: []
      },
      categories: [
        {
          id: 1,
          name: "ການພັດທະນາເວັບ",
          icon: "💻",
          description: "HTML, CSS, JavaScript, React, Vue",
          courseCount: 24,
          color: "bg-blue-50 text-blue-600"
        }
      ],
      stats: {
        students: "2,500+",
        courses: "150+",
        instructors: "45+",
        completionRate: "94%"
      },
      testimonials: [],
      contact: {
        phone: "+856 20 12345678",
        email: "info@coursehubpro.com",
        address: "ວຽງຈັນ, ສປປ ລາວ"
      },
      social: {
        facebook: "https://facebook.com/coursehubpro",
        instagram: "https://instagram.com/coursehubpro",
        youtube: "https://youtube.com/coursehubpro"
      }
    };
    
    return NextResponse.json(defaultData, { status: 200 });
  }
}
