# Bingo Jacinto

Bingo Jacinto is a web application for managing and printing 90-ball bingo cards. This project is built using React, TypeScript, and Tailwind CSS, and it integrates with Supabase for authentication and data management.

## Features

- User authentication with email/password and Google OAuth.
- Upload and process bingo card files (PDF, images, or JSON).
- Dynamic rendering of bingo cards with validation for 90-ball bingo rules.
- Print layout for bingo cards formatted for A4 paper.
- Dashboard for managing bingo cards and verifying winning cards.

## Project Structure

```
bingo-jacinto
├── src
│   ├── components
│   │   ├── CartonSheet.tsx
│   │   ├── BingoCard.tsx
│   │   ├── FileUploader.tsx
│   │   ├── ProtectedRoute.tsx
│   │   └── RoleGuard.tsx
│   ├── lib
│   │   └── supabase.ts
│   ├── pages
│   │   ├── Auth.tsx
│   │   ├── Dashboard.tsx
│   │   └── Verifier.tsx
│   ├── styles
│   │   └── print.css
│   ├── types
│   │   └── bingo.ts
│   ├── utils
│   │   ├── bingoParser.ts
│   │   └── bingoValidator.ts
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── package.json
├── tailwind.config.ts
├── postcss.config.js
├── tsconfig.json
├── vite.config.ts
├── .env.example
└── README.md
```

## Getting Started

### Prerequisites

- Node.js (version 14 or higher)
- npm or yarn

### Installation

1. Clone the repository:
   ```
   git clone <repository-url>
   cd bingo-jacinto
   ```

2. Install dependencies:
   ```
   npm install
   ```

3. Set up environment variables:
   - Copy `.env.example` to `.env` and fill in the required Supabase credentials.

### Running the Application

To start the development server, run:
```
npm run dev
```

Open your browser and navigate to `http://localhost:3000` to view the application.

### Building for Production

To create a production build, run:
```
npm run build
```

### License

This project is licensed under the MIT License. See the LICENSE file for more details.