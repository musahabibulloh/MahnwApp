# Manhwapp Desktop 🚀

Manhwapp Desktop is a premium, sleek, and feature-rich desktop application for reading Manga, Manhwa, and Manhua directly from Komiku. It offers a seamless reading experience with a beautiful UI, built-in reading history, and an integrated library.

Built with **Electron**, **React**, **TypeScript**, and **Vite**, Manhwapp provides a blazingly fast and responsive interface that adapts to both Desktop and Mobile-like view modes.

## ✨ Features

- 📖 **Read from Komiku:** Direct access to thousands of Manga, Manhwa, and Manhua chapters.
- 🎨 **Sleek UI/UX:** A modern, glassmorphism-inspired design with smooth micro-animations.
- 📱 **Dual View Modes:** Seamlessly toggle between a full-width Desktop Mode and a compact Mobile Mode.
- 🔍 **Zoom Controls:** Fully responsive zooming controls (In, Out, and Reset) depending on your view mode.
- 📚 **Library System:** Save your favorite series to your personal Library for easy access.
- 🕒 **Reading History & Auto-Scroll:** Instantly records your reading progress. The app automatically jumps back to your exact scroll position when you return to a chapter!
- 🔒 **Secure Production Build:** Dedicated production environment with DevTools, Context Menus, and Inspect Element shortcuts strictly disabled.

## 🛠️ Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Lucide React
- **Backend:** Express (Internal API Scraper), Cheerio, Axios
- **Desktop Wrapper:** Electron, Electron-Builder

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/musahabibulloh/MahnwApp.git
   cd MahnwApp
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start Development Mode:
   ```bash
   npm run electron:dev
   ```
   *This command spins up the Vite frontend, the internal Express API, and the Electron wrapper simultaneously.*

### Build for Production (Windows .exe)

To generate a production-ready `.exe` installer (complete with the custom Manhwapp icon and secured DevTools):

```bash
npm run electron:build
```
The compiled installer will be available in the `dist-electron/` folder.

## 📝 License
This project is for educational and personal use. All manga/manhwa contents are scraped from and belong to [Komiku](https://komiku.org).
