# Industrial Data Ingestion Portal (v2.0)

This is the frontend component of the Edge AI technical manual ingestion system. It provides a secure administrative interface for data stewards and a simplified, role-based document access portal for field technicians.

## 🚀 Quick Start (Dev)

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Environment Setup**
   Create a `.env` file or use the default:
   ```env
   VITE_API_URL=http://localhost:8000/api
   ```

3. **Run Dev Server**
   ```bash
   npm run dev
   ```

## 🔐 Auth & RBAC Setup
The app uses a 3-tier role system based on the backend user profile:
- **System Administrator**: Full read/write access + config.
- **Data Steward**: Document ingestion and list views.
- **Field Technician**: Specialized session-based views (Maintenance/Engineering/Safety).

**Mock Login (for no-backend testing):**
- admin / admin
- tech / tech

## 🏗️ Technical Architecture
- **State Management**: React Context (`src/context/AuthContext.jsx`) is used for global session state. We opted for Context over Redux to keep the bundle size small for low-bandwidth edge environments.
- **API Flow**: Axios interceptors handle automatic Bearer token injection and global 401 response handling.
- **Design Strategy**: "Industrial Modern" – focused on high-contrast, large touch-targets, and tabular data density for field use.

## 🛠️ TODO / Future Work
- [ ] Implement robust PDF.js viewer instead of the current alert mock.
- [ ] Add offline caching layer (Service Worker) for technician roles in low-connectivity zones.
- [ ] FIXME: Metadata builder needs more validation before submission.
- [ ] Implement dark-mode variant for night-shift operations.

---
*Built for the Edge AI Team @ Industrial Solutions Corp.*
