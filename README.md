# Course Platform v2 🎓

A modern online learning management system built with Next.js 15, featuring comprehensive course management, user authentication, payment processing, and admin controls.

## ✨ Features

### 🎯 Core Features
- **Course Management**: Create, edit, and manage online courses with lessons
- **User Authentication**: Secure login/register system with JWT tokens
- **Payment Processing**: Multiple payment methods including QR codes
- **Admin Dashboard**: Comprehensive admin panel for content management
- **Responsive Design**: Mobile-first design with Tailwind CSS
- **Real-time Notifications**: Push notifications and email alerts

### 🛠 Technical Features
- **Next.js 15**: Latest React framework with App Router
- **TypeScript**: Type-safe development
- **Prisma**: Modern database toolkit
- **MySQL**: Reliable database solution
- **Authentication**: JWT-based auth system
- **File Uploads**: Image and document upload support
- **Email System**: SMTP integration for notifications

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- MySQL 8.0+
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/johnnckr/course-platform-v2.git
   cd course-platform-v2
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   ```
   Configure your database and other settings in `.env.local`

4. **Set up the database**
   ```bash
   npx prisma generate
   npx prisma db push
   npx prisma db seed
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

6. **Access the application**
   - Frontend: http://localhost:3000
   - Admin Panel: http://localhost:3000/admin

## 📱 Tech Stack

- **Frontend**: Next.js 15, React 18, TypeScript
- **Styling**: Tailwind CSS, shadcn/ui components
- **Backend**: Next.js API Routes
- **Database**: MySQL with Prisma ORM
- **Authentication**: JWT tokens
- **File Storage**: Local file system
- **Email**: SMTP integration
- **Payments**: QR Code and bank transfer support

## 🏗 Project Structure

```
course-platform-v2/
├── app/                    # Next.js App Router
│   ├── admin/             # Admin panel pages
│   ├── api/               # API routes
│   ├── courses/           # Course pages
│   └── ...
├── components/            # Reusable components
├── lib/                   # Utility libraries
├── prisma/               # Database schema
├── public/               # Static assets
└── types/                # TypeScript types
```

## 🔧 Configuration

### Environment Variables
```env
DATABASE_URL="mysql://username:password@localhost:3306/course_platform"
JWT_SECRET="your-secret-key"
NEXTAUTH_SECRET="your-nextauth-secret"
```

### Database Setup
The project uses MySQL with Prisma. Make sure to:
1. Create a MySQL database
2. Update `DATABASE_URL` in your `.env.local`
3. Run migrations: `npx prisma db push`

## 🎯 Usage

### For Students
1. Register/Login to your account
2. Browse available courses
3. Enroll in courses
4. Track your progress
5. Complete lessons and get certificates

### For Instructors
1. Access admin panel at `/admin`
2. Create and manage courses
3. Upload course materials
4. Monitor student progress
5. Manage payments and orders

### For Administrators
1. Full system administration
2. User management
3. Content moderation
4. Analytics and reports
5. System settings

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙋‍♂️ Support

If you have any questions or need help, please:
- Open an issue on GitHub
- Contact: johnnckr@gmail.com

## 🌟 Acknowledgments

- Next.js team for the amazing framework
- Vercel for deployment platform
- Tailwind CSS for styling
- Prisma for database management

---

Built with ❤️ by [johnnckr](https://github.com/johnnckr)
