# 🏋️ GymOn - Fitness Community Platform

**🚀 Live Preview: [https://ironvault-gym-rag1.arcada.app/](https://ironvault-gym-rag1.arcada.app/)**

A comprehensive full-stack fitness community application built with modern web technologies. Connect with fellow fitness enthusiasts, track your workouts, share progress, and achieve your health goals together.

## ✨ Features

### 👤 User Side Features
- **User Authentication**: Secure login and registration with Google OAuth
- **Profile Management**: Create and customize your fitness profile
- **Workout Sharing**: Post your fitness journey as "snaps" with photos and updates
- **Social Features**: Follow other users, like and comment on their posts
- **Diet Plans**: Access and track personalized diet plans
- **Equipment Library**: Browse fitness equipment recommendations
- **Leaderboard**: Compete with other community members and track rankings
- **Real-time Chat**: Connect with other users through in-app messaging
- **My Locker**: Personal dashboard to manage your content and settings

### 🔐 Admin Side Features
- **Admin Dashboard**: Comprehensive analytics and overview
- **Member Management**: View and manage all platform users
- **Content Moderation**: Moderate user posts and snaps
- **Diet Plan Management**: Create and manage diet plans
- **Equipment Management**: Add and update fitness equipment listings
- **Chat Management**: Monitor and manage community communications
- **Arena Management**: Oversee platform competitions and events

## 🚀 Tech Stack
- **Frontend**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS 4, Framer Motion for animations
- **Backend**: Supabase
- **UI Components**: Lucide React icons
- **Routing**: React Router v7
- **Deployment**: Vercel-ready configuration

## 🛠️ How to Run the Project

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- Supabase account (for backend services)

### Installation Steps

1. **Clone the repository**
   ```bash
   git clone https://github.com/ayush-kadiya/GymOn.git
   cd GymOn
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Variables**
   Create a `.env` file in the root directory and add your Supabase credentials:
   ```env
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to `http://localhost:5173` to see the application running.

### Build for Production
```bash
npm run build
```

### Preview Production Build
```bash
npm run preview
```

## 📁 Project Structure
```
GymOn/
├── src/
│   ├── components/     # Reusable UI components
│   ├── contexts/       # React contexts (Auth, etc.)
│   ├── lib/           # Utility functions and API clients
│   ├── pages/         # Application pages
│   │   ├── admin/     # Admin dashboard pages
│   │   └── ...        # User-facing pages
│   └── App.tsx        # Main application component
├── api/               # Backend API routes
├── public/            # Static assets
└── ...config files
```

## 🎯 Pages Overview

### Public Pages
- **Home**: Landing page with platform overview
- **Login**: Authentication page
- **Arena**: Main community feed
- **Diet**: Diet plans and nutrition tracking
- **Equipment**: Fitness equipment catalog
- **Leaderboard**: Community rankings
- **Members**: Browse platform members
- **MyLocker**: User's personal space
- **Snaps**: User's workout posts feed

### Admin Pages
- **AdminDashboard**: Overview and analytics
- **AdminArena**: Manage community content
- **AdminChat**: Moderate communications
- **AdminDiet**: Manage diet plans
- **AdminEquipment**: Manage equipment listings
- **AdminMembers**: Manage users
- **AdminSnaps**: Moderate user posts

## 📝 License & Copyright

© 2026 [ayush-kadiya](https://github.com/ayush-kadiya). All rights reserved.

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

**⚠️ Important Notice**: This is a portfolio/project work. This code is provided for educational and demonstration purposes only. It is not intended for production use without proper modification, security auditing, and compliance with all applicable laws and regulations. All rights are reserved by the repository owner.

---

## 🤝 Contributing
This is a personal project, but if you find any issues or have suggestions, feel free to open an issue or submit a pull request!

## 📧 Contact
For any questions or inquiries, please reach out through GitHub or email at ayushkadiya1609@gmail.com.