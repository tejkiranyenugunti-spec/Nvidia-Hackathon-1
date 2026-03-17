# Push this project to your GitHub

Your code is committed locally. To push to [your GitHub profile](https://github.com/tejkiranyenugunti-spec):

## 1. Create a new repository on GitHub

1. Go to **https://github.com/new**
2. **Repository name:** `Nvidia-Hackathon-1` (or e.g. `accessibility-navigator`)
3. **Description (optional):** e.g. "Accessibility Navigator – NVIDIA Agents for Impact Hackathon @ SJSU"
4. Choose **Public**
5. **Do not** check "Add a README" or "Add .gitignore" (you already have them)
6. Click **Create repository**

## 2. Push from your machine

The remote **origin** is already set to `https://github.com/tejkiranyenugunti-spec/Nvidia-Hackathon-1.git`.

**If you created the repo with the name `Nvidia-Hackathon-1`:**

```bash
cd "/Users/tejkiranyenugunti/Desktop/Nvidia Hackathon 1"
git push -u origin main
```

**If you used a different repo name** (e.g. `accessibility-navigator`), update the remote then push:

```bash
cd "/Users/tejkiranyenugunti/Desktop/Nvidia Hackathon 1"
git remote set-url origin https://github.com/tejkiranyenugunti-spec/YOUR-REPO-NAME.git
git push -u origin main
```

## 3. After the first push

Your project will be at:

- **https://github.com/tejkiranyenugunti-spec/Nvidia-Hackathon-1** (if you used that name)

`.env` and `.env.local` are **not** pushed (they are in `.gitignore`). Add your API keys in the repo’s environment or locally after cloning.
