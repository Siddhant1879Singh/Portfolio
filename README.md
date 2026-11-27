# Siddhant Singh: portfolio

A multi-page portfolio with a Node/Express REST backend and a small retrieval-based
Q&A ("Ask") that answers only from the content in `data/`.

Pages: Home (latest projects + Ask), Experience, Projects, Skills, Contact.

## Deploy on Render (about 5 minutes)

1. Create a new GitHub repository and push this folder to it
   (`git init && git add . && git commit -m "portfolio" && git branch -M main && git remote add origin <your-repo-url> && git push -u origin main`).
2. In Render choose **New + > Web Service**, connect the repository and use:
   - Runtime: **Node**
   - Build command: `npm install`
   - Start command: `npm start`
   - Health check path: `/healthz`
   (Or choose **New + > Blueprint**, and Render reads `render.yaml` for you.)
3. Click **Create Web Service**. Your site is live at the `onrender.com` URL when the build finishes.

Free Render services go to sleep when idle, so the first visit after a while can take about 30 seconds.

### Optional: get contact messages by email
Without this, messages are written to the Render logs. To receive them by email, add these environment variables in Render:
- `RESEND_API_KEY`: API key from resend.com
- `CONTACT_TO`: the email you signed up to Resend with

## Run locally
```
npm install
npm start      # http://localhost:3000
```

## Edit your content
Everything on the site and in the Ask box comes from `data/*.json`:
- `projects.json`: newest first. Set `status` to "Personal project", etc., and add a `"github"` link if you like.
- `experience.json`, `skills.json`, `profile.json`: work, skills, education, achievements and links.

Restart (or redeploy) after editing. The Ask box rebuilds its index from these files on startup.

## API
- `GET /api/profile`, `/api/projects`, `/api/experience`, `/api/skills`
- `POST /api/ask` with `{ "question": "..." }` returns the matching notes with sources
- `POST /api/contact` with `{ "name", "email", "message" }`
- `GET /healthz`

## Notes
- The Ask box is retrieval-only: it returns the closest passages from your own notes and says when it has nothing relevant, so it can't invent facts.
