# ID Lanka (Pvt) Ltd — Employee IN/OUT & Outstation Sales Attendance App

## Quick Setup (Windows / PowerShell)

1. Extract `idl-attendance.zip` into `C:\idl-attendance` (or your preferred folder).
2. Open PowerShell in the project folder and run:
   ```powershell
   npm install
   npx prisma generate
   npx prisma db push
   npm run dev
   ```
3. Open `http://localhost:3000` in your browser.
4. For HR / Supervisor view, open `http://localhost:3000/admin` with passcode `IDL2026ADMIN`.
