# AI Interview Ready Platform

> Practice role-specific mock interviews, get AI feedback on your answers, and save questions to revisit later.

🔗 **Live app:** [ai-interview-ready-platform.vercel.app](https://ai-interview-ready-platform.vercel.app/)

![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-0F172A?logo=tailwindcss&logoColor=38BDF8)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-DC382D?logo=redis&logoColor=white)
![Gemini](https://img.shields.io/badge/Google_Gemini-4285F4?logo=googlegemini&logoColor=white)
![Resend](https://img.shields.io/badge/Resend-000000?logo=resend&logoColor=white)
![Lucide React](https://img.shields.io/badge/Lucide_React-5A5A5A?logo=lucide&logoColor=white)

## Overview

AI Interview Ready is a full-stack interview practice app. Choose a job role, experience level, difficulty, and job description to generate tailored questions. Answer them, review AI-generated feedback and scores, and save questions as flashcards for revision.

## Glimpse of My Project

| Home Dashboard | Profile |
|---|---|
| ![Home dashboard](Frontend/public/Home.png) | ![User profile](Frontend/public/Profile.png) |

| Performance | Interview History |
|---|---|
| ![Performance dashboard](Frontend/public/Performance.png) | ![Interview history](Frontend/public/History.png) |

| Revision Deck |
|---|
| ![Revision deck](Frontend/public/Revision.png) |

## Features

- **Accounts and authentication:** Register, sign in, and sign out using an HTTP-only refresh-token cookie.
- **Email verification:** Verify your account with a one-time email code.
- **Password recovery:** Request an email code and reset your password.
- **Profile:** View and edit your location, field of expertise, bio, and skills.
- **Mock interviews:** Generate 1–15 role-specific questions with ideal-answer guides.
- **Answer review:** Save your responses and compare them with the ideal answers.
- **AI evaluation:** Get an overall score, category breakdown, strengths, and suggested improvements.
- **Interview history and performance:** Review past sessions and track your results.
- **Revision deck:** Save interview questions as flashcards.
- **Account deletion:** Delete your profile and saved revision questions. Interview history is retained.
- **Protected pages:** Signed-in access for the dashboard, profile, interviews, history, performance, and revision pages.

## Tech Stack

| Area | Technologies |
|---|---|
| Frontend | React, Vite, React Router, Tailwind CSS, Axios, TanStack Query |
| Backend | Node.js, Express |
| Database | MongoDB with Mongoose |
| OTP storage | Redis |
| AI | Google Gemini |
| Email | Resend |
| Authentication | JWT, HTTP-only cookies, bcrypt |

## Interview Flow

1. Choose interview details and provide a job description.
2. The backend asks Gemini to generate role-specific questions and ideal-answer guides, then saves the session.
3. Answer the questions and submit your responses.
4. Request an AI evaluation to receive an overall score, category scores, strengths, and improvements.
5. Review the session later in your history or save questions to the revision deck.

## Possible Future Improvements

- Interview timer and AI-generated follow-up questions
- Admin dashboard and platform statistics
- Further accessibility 

## Feedback

Feedback, bug reports, and feature suggestions are welcome. If you find the project useful, consider giving it a star.
- Gmail: jhaashutosh0811@gmail.com
