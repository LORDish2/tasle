# Tasle

Tasle helps middle and high school students explore activities, plan for college, and learn from mentor advice. Students can follow step-by-step activity pathways, save their next steps in private Notes, and build a portfolio preview.

## Run locally

Use Node.js 24 and npm. In the project folder, run:

```sh
npm ci
TASLE_MENTOR_CODE="$(openssl rand -hex 16)"
printf 'Local mentor access code: %s\n' "$TASLE_MENTOR_CODE"
TASLE_MENTOR_CODE="$TASLE_MENTOR_CODE" npm run preview
```

Open [Tasle on localhost](http://localhost:8084/). Complete student setup, then browse **Ideas** or open **Mentor advice** on Home. To try posting, choose **Draft mentor advice**, enter the code printed in your terminal, and select **Share with students**. Open a separate browser profile and refresh the advice feed to see the shared post.

## How data is stored

- Your profile, drafts, and Notes are stored in your browser. Student setup does not create an online account.
- Shared mentor advice is stored in a local SQLite database. Fictional examples are labeled and appear while the feed is empty.
- The preview listens locally. A hosted instance requires server deployment and persistent storage.

## Checks

```sh
npm run lint
npx tsc --noEmit
```

See [LICENSE](LICENSE) for the license included with the project.
