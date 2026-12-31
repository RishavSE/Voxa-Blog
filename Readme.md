<h1 align="center">🎥 Voxalog 📹</h1> <p align="center"> <b>Create. Share. Engage.</b> </p><p align="center">

<img src="https://img.shields.io/badge/Frontend-React.js-blue?style=for-the-badge"/>
<img src="https://img.shields.io/badge/Backend-Node.js-green?style=for-the-badge"/>
<img src="https://img.shields.io/badge/Database-MongoDB-green?style=for-the-badge"/>
<img src="https://img.shields.io/badge/Cloud-Cloudinary-blue?style=for-the-badge"/>
<img src="https://img.shields.io/badge/Auth-JWT-orange?style=for-the-badge"/>
<img src="https://img.shields.io/badge/Security-Bcrypt-red?style=for-the-badge"/>
<img src="https://img.shields.io/badge/API-Axios-blue?style=for-the-badge"/>
<img src="https://img.shields.io/badge/Status-Active-success?style=for-the-badge"/>

</p>
 <p align="center"> Voxalog is an AI-powered full-stack blogging platform where creators can turn images and prompts into editable blog drafts, publish their stories, and connect with readers. </p>
<h2 align="center">📌 Overview</h2>

Voxalog is an AI-powered blogging platform built using the MERN stack. Alongside a rich-text editor and social features, creators can provide an image and a writing prompt to generate a blog title, description, and editable draft with the Gemini API.

The platform integrates secure authentication, AI-assisted writing, rich text editing, and community engagement into one content-creation experience.

Generated drafts are starting points that creators can review and edit before publishing.

<h2 align="center">🧠 Vision</h2> <p align="center"> <b>Content creation should be AI-assisted, expressive, and interactive.</b> </p>

Voxalog aims to:

• Enable effortless blog creation
• Turn images and prompts into editable blog drafts
• Encourage social engagement
• Provide a secure user environment
• Deliver a clean and responsive experience
• Build a scalable content-sharing ecosystem

<h2 align="center">✨ Platform Highlights</h2>

✔ Secure authentication system
✔ Rich text blogging experience
✔ Gemini-powered blog title, description, and draft generation from an image and prompt
✔ Real-time likes & comments
✔ Personalized user dashboards
✔ Responsive modern UI
✔ Scalable MERN architecture

<h2 align="center">🔐 Authentication & Access Control</h2>

Voxalog ensures strong security and access control using modern authentication techniques.

Features

• JWT-based authentication
• Password hashing using bcrypt
• Secure login and registration
• Forgot/reset password via modal
• Protected routes
• Role-based access (User/Admin – upcoming)

<h2 align="center">📝 Blog Management System</h2>

Voxalog provides a powerful blog creation and management system.

Capabilities

• Create and publish blogs
• Edit and update blogs
• Delete blogs anytime
• View trending and latest blogs

Rich Text Editor Features

• Bold, italic, underline
• Text color and highlight
• Text alignment (left, center, right)
• Image and video uploads
• Image preview and crop controls
• Generate an editable blog title, description, and body from an uploaded image and prompt

<h2 align="center">🌐 Social Interaction Engine</h2>

The platform promotes user engagement through interactive features.

Features

• Like any blog
• Comment on posts
• Delete your own comments
• Real-time like and comment counts
• View all public blogs

<h2 align="center">🎨 Modern User Experience</h2>

Voxalog is designed with simplicity and usability in mind.

UI Highlights

• Fully responsive design
• Clean layout using CSS
• Smooth modal blur effects
• Fast and intuitive navigation

<h2 align="center">📊 User Dashboard</h2>

Each user gets a personalized dashboard to manage content.

Features

• Manage your blogs
• Track engagement
• Quick access to editing tools
• Seamless navigation

<h2 align="center">🧱 Tech Stack</h2>

| Layer | Technology |
| --- | --- |
| Frontend | React.js |
| Backend | Node.js + Express |
| Database | MongoDB |
| Media storage | Cloudinary |
| Authentication | JWT |
| Security | bcrypt |
| API communication | Axios |
| AI content generation | Gemini 2.5 Flash API |
| Styling | CSS |

<h2 align="center">⚡ Architecture Highlights</h2>

Voxalog follows scalable and maintainable system design principles.

• Modular MERN architecture
• Secure authentication flow
• Efficient API communication
• Gemini API key and image-generation requests handled by the backend
• Clean frontend-backend separation
• Optimized data handling

<h2 align="center">📌 Roadmap</h2>

• Admin dashboard with analytics
• Blog search & tag filtering
• SEO optimization
• More AI writing tools and summaries
• Notification system

<h2 align="center">🚀 Project Status</h2>

• Core features implemented
• Platform stable and functional
• Actively improving features
• Designed for scalability

<h2 align="center">🤝 Contributing</h2>

Contributions are welcome.

Steps:

Fork the repository<br>
Create a feature branch<br>
Commit your changes<br>
Submit a pull request
<h2 align="center">👨‍💻 Developer</h2> <p align="center"> <b>Rishav Kumar Singh</b><br> MERN Stack Developer<br> Full Stack Builder • Problem Solver  
</p> <p align="center"> 📫 Email: rishavse06@gmail.com </p>
<h2 align="center">⭐ Final Thought</h2> <p align="center"> Voxalog is built for creators who believe content should be<br><br> <b>expressive • interactive • impactful</b> </p> <p align="center"> 🎥 <b>Create. Share. Engage.</b> </p>
<h2 align="center">📜 License</h2> <p align="center"> This project is licensed under the <b>MIT License</b> </p>

## AI blog draft generation

The blog editor can generate a title, description, and editable blog body from an uploaded image and your prompt using the Gemini 2.5 Flash API. Add `GEMINI_API_KEY` to `backend/.env` and restart the backend. Keep the API key on the backend; do not add it to the frontend environment. Images for generation must be 10 MB or smaller, and prompts are limited to 2,000 characters. Review and edit generated drafts before publishing.
