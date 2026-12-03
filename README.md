<div align="center">

# 🏫 EduManage

### Your whole school, in one calm place.

![Next.js](https://img.shields.io/badge/Next.js-14-101a33?style=for-the-badge&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-101a33?style=for-the-badge&logo=typescript&logoColor=white)
![Status](https://img.shields.io/badge/Status-Demo-b8914a?style=for-the-badge)

A school management demo with a modern dashboard, CRUD screens and simulated SMS alerts.

[Features](#-features) · [Quick Start](#-getting-started) · [Structure](#-project-structure) · [SMS](#-sms) · [Roadmap](#-roadmap)

</div>

---

> [!IMPORTANT]
> **Demo, not production-ready.** Login accepts any credentials, data is stored only in your browser, and no SMS is delivered. Do not enter real student or parent data.

---

## ✨ Features

| Module | Description |
|--------|-------------|
| 🎓 Students | Add, edit, view and delete students with guardian info |
| 👩‍🏫 Teachers | Profiles, subjects and class assignments |
| 📚 Classes & Subjects | Class sections, rooms and subjects |
| ✅ Attendance | P/A/L marking by class and date |
| 📱 SMS (simulated) | Absent alerts, notices and bulk messages |
| 🔐 Login (demo) | Admin and Teacher views |
| 📢 Notices | Announcements with optional SMS |
| 📝 Exams & Results | Schedule exams and record marks |
| 💰 Fees | Paid, pending and overdue payments |
| 📅 Timetable | Editable weekly grid per class (4 periods) |
| 📖 Library | Book inventory and issue records |
| 🚌 Transport | Routes, drivers and stops |

---

## 🛠 Technology Stack

- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **Styling:** Custom CSS
- **Icons:** Lucide React
- **Storage:** Browser localStorage with sample data

---

## 🚀 Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Choose **Admin** or **Teacher** and sign in with any email and password.

Teachers do not see the Teachers, Fees or Settings pages.

---

## 📁 Project Structure

```
school-mgmt/
├── app/            # One folder per page, plus api/sms
├── components/
│   ├── Crud.tsx    # Shared table and form
│   └── layout/     # AppLayout, Sidebar, Topbar
└── lib/
    ├── data.ts     # Sample data
    ├── store.ts    # localStorage state
    └── sms.ts      # SMS request and log
```

---

## 🔌 SMS

Messages are logged with the status **Simulated**. An alert is triggered when a student is marked absent, when a notice is saved with the SMS box ticked, or when you send one manually.

To send real messages, first add server-side authentication, then connect your provider in `app/api/sms/route.ts`. Keep the API key in `.env.local`, never in the browser.

---

## 🧩 Roadmap

- REST API (Node.js + Express) and a database (MongoDB)
- Real authentication (JWT + bcrypt) with server-enforced roles
- Live SMS delivery

---

## 📦 Production Build

```bash
npm run build
npm run start
```

---

<div align="center">

Built with ❤️ for modern school administration.

</div>
