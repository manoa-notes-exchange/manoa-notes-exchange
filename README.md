# Mānoa Notes Exchange

[![ci](https://github.com/manoa-notes-exchange/manoa-notes-exchange/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/manoa-notes-exchange/manoa-notes-exchange/actions/workflows/ci.yml)

**Mānoa Notes Exchange** is a place for University of Hawaiʻi at Mānoa students to share study materials (notes, study guides, practice problems and cheat sheets) organized by course, semester and instructor. Materials are links to files students host themselves, such as Google Drive, Google Docs or GitHub. Anyone can read; signing in lets students upload, save courses and bookmark materials.

* **Project Home Page (User Guide & Developer Guide):** https://manoa-notes-exchange.github.io/
* **Live Application:** https://manoa-notes-exchange.vercel.app/

## Developer Documentation

* **[docs/SETUP.md](docs/SETUP.md)**: Local setup: PostgreSQL, `.env`, migrations, seeding, running the app, and catching up after someone else's merge.
* **[docs/BUILD-A-PAGE.md](docs/BUILD-A-PAGE.md)**: How to add a page or feature: protecting pages, reading and saving data, tests, and merging.
* **[docs/DATABASE.md](docs/DATABASE.md)**: How pages read and save data, the tables (`User`, `Course`, `Instructor`, `Offering`, `Material`, `Bookmark` and saved courses), and how to change them safely.
* **[docs/MOCKUPS.md](docs/MOCKUPS.md)**: The Milestone 1 mockup pages.

## Quick Start

Full steps, with troubleshooting, are in [docs/SETUP.md](docs/SETUP.md).

1. Clone the repository and install dependencies:
   ```bash
   git clone https://github.com/manoa-notes-exchange/manoa-notes-exchange.git
   cd manoa-notes-exchange
   npm install
   ```
2. Start PostgreSQL and create the local database:
   ```bash
   sudo service postgresql start
   createdb manoa_notes
   ```
3. Copy `sample.env` to `.env`, then set `DATABASE_URL` to your local database and replace `AUTH_SECRET` with your own value (`openssl rand -base64 32`). `.env` is never committed.
4. Create the tables and add the starter data:
   ```bash
   npx prisma migrate dev
   npx prisma generate
   npm run seed
   ```
5. Start the development server and open http://localhost:3000:
   ```bash
   npm run dev
   ```
