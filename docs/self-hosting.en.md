# Hosting Artia yourself (for writers who don't code)

[繁體中文](self-hosting.zh-TW.md)

This guide is for writers who don't write code: how to run your Artia site on your own computer, how to put it on the internet for readers, and how to update it later.

First, what kind of site Artia is, so you can decide whether hosting it yourself suits you:

- Artia is **not** just a set of web pages. It includes a small server program (run by Node.js) that has to keep running: it checks passwords for locked chapters and sends contact-form mail. So to put it online you need **a host that can run Node.js programs**; space that only serves static pages (such as GitHub Pages) cannot run it.
- Hosting it yourself means you take care of these things: installing Node.js, putting the site on a host, updating when a new Artia version comes out, and dealing with host problems.
- License: you may host it yourself and modify it; you may not use Artia to run a hosting service for other people. See [LICENSE](../LICENSE) and [TRADEMARKS.md](../TRADEMARKS.md).

---

## 1. What's in the folder

After unzipping, these are the only things you'll use:

| Item | What it is | Do you touch it? |
|------|------------|------------------|
| `content/` folder | Your works (Markdown files and images exported from Arthub) | Replace it as a whole when your works change |
| `site.config.json` | Site settings: name, theme, home page text, author bio… | Edit it to change settings |
| `public/` folder | Files served as-is, e.g. your avatar `avatar.png`, the site icon `favicon.ico` | Put files here to change the avatar or icon |
| `start.bat` / `start.command` / `start.sh` | Launchers (Windows / macOS / Linux) | Double-click to run |
| `.env.example` | Template for contact-form mail settings (only needed if you turn on the contact form) | See "Contact form" |

Everything else is the site's own program; you don't need to touch it.

### Changing your content

Put the new content into `content/` (delete the old files first, then add the new ones), then **run the launcher again**. Content is added to the site during the "build" step, so just swapping files without restarting changes nothing on the site.

### Changing settings

Open `site.config.json` in Notepad (Windows) or TextEdit (macOS), edit it, save, then **run the launcher again**.

- What each field means is described in the "site settings" section of the [README](../README.md) (in Chinese); `site.config.example.json` has an example value for every field.
- Keep the file in UTF-8 and valid JSON (don't drop quotes or commas). If something is wrong, the launcher stops at the "build" step and lists which field is wrong.
- What you write in this file is public on your site. **Never put passwords or similar secrets in it.**

---

## 2. Running it on your own computer

### Step 1: Install Node.js

Go to <https://nodejs.org>, download the version marked "**LTS**", and install it (the default options are fine). You only need to do this once.

### Step 2: Unzip

Unzip the Artia archive somewhere easy to find, for example a `my-artia` folder on your desktop.

### Step 3: Double-click the launcher

| Computer | Run |
|----------|-----|
| Windows | double-click `start.bat` |
| macOS | double-click `start.command` |
| Linux | run `sh start.sh` in a terminal |

A text window opens and does the following:

1. Checks that Node.js is installed and the version is right. If not, it tells you which version to install and where to download it, then waits so you can read it.
2. The **first time**, it downloads the packages the site needs. This takes a few minutes and needs an internet connection. Later runs skip this.
3. Builds the site (every time you start it; about a minute or two).
4. Starts the site and opens your browser.

### Step 4: Open the browser

Your browser opens <http://localhost:3000> automatically. If it doesn't, type that address into the browser yourself.

This address **only works on your own computer**; nobody else can reach it. To let readers see your site, see "Putting it on the internet" below.

**Closing the text window stops the site.**

### Common problems

- **macOS says `start.command` can't be opened (unidentified developer)**: open System Settings → Privacy & Security, find the message about `start.command`, and choose to open it anyway. Or open Terminal, type `sh ` (with a space after it), drag `start.sh` into the Terminal window, and press Enter.
- **It says port 3000 is already in use**: usually a launcher window from before is still open. Close it and try again.
- **The build fails**: usually a mistake in `site.config.json`; fix the field named in the message.
- **The contact page says mail can't be sent right now**: that is expected when trying the site on your own computer. Set it up as described in "Contact form" once the site is online.

---

## 3. Putting it on the internet

For readers to reach your site at an address, you need a host that **can run Node.js programs and stays on**. Two ways are described below. Either way, keep in mind:

- **Your content is uploaded along with the program.** The full text of locked chapters is also in `content/`. So if your files go through a code-hosting site such as GitHub, that repository **must be Private**; otherwise anyone can read your locked chapters directly.
- After changing content or settings, you need to deploy (build) again for the changes to show.

### Option A: Docker (you have your own server)

If you have a server with Docker installed (your own machine or a rented virtual server), Artia already includes a `Dockerfile` and `docker-compose.yml`:

1. Copy the whole folder (including `content/` and `site.config.json`) to the server.
2. If you want the contact form, prepare `.env` as described in "Contact form".
3. In that folder, run:

   ```bash
   docker compose up -d --build production
   ```

4. The site starts on port 3000 of the server.
5. After changing content or settings, run step 3 again.

For people to reach it by a domain name (e.g. `https://my-novel.example`) you also need to set up the domain and HTTPS yourself; how depends on your server and is not covered here. More Docker details are in [DEPLOYMENT.md](DEPLOYMENT.md) (in Chinese).

### Option B: A hosting platform that runs Node.js (Render as an example)

If you'd rather not manage a server, you can use a platform that runs Node.js, such as [Render](https://render.com). For prices and limits, go by what Render's own site says. Render builds from a GitHub (or GitLab) repository, so you first put your folder there:

1. **Let `content/` be uploaded**: open the `.gitignore` file in the folder with a text editor, delete the line `/content/`, and save. (That line keeps works out of Artia's own code repository; your repository has to include your content so the platform can build it.)
2. Create a **Private** repository on GitHub and upload the whole folder (not `node_modules/`, `.output/` or `.nuxt/`; `.gitignore` already leaves them out).
3. On Render, create a new **Web Service** linked to that repository, with these settings:

   | Field | Value |
   |-------|-------|
   | Language (Runtime) | `Node` |
   | Build Command | `npm ci --include=dev && npm run build` |
   | Start Command | `node .output/server/index.mjs` |

4. Under **Environment Variables**, add:

   | Name | Value | Why |
   |------|-------|-----|
   | `NODE_VERSION` | `24` | Picks the Node.js version; Artia needs a recent one |
   | `HOST` | `0.0.0.0` | Lets the platform reach the site |

   If you want the contact form, add the settings from "Contact form" here too (**don't** put them in a file and upload it).
5. Once created, Render builds the site and gives you an address when it's done.
6. To change content or settings later: update the files in the repository, and Render builds again (or redeploy manually on Render).

---

## 4. Locked chapters

Chapters you locked with a password in Arthub **stay locked** on your self-hosted site: readers must enter the password you set in Arthub. The password check happens in the site's server program; the web page contains neither the chapter text nor the password itself (only a hash of it).

The one thing to keep in mind: the full text of locked chapters is in your `content/` folder. The site doesn't publish it, but if you put the folder somewhere public (such as a public GitHub repository), people can read it directly.

---

## 5. Contact form (only if you want one)

The contact form appears only when `contact.enabled` in `site.config.json` is `true`. Sending mail needs a mailbox account for sending (SMTP). These are secrets, so **they don't go in `site.config.json`**:

- **Docker**: copy `.env.example` to `.env` and fill in the fields (each is explained in the file).
- **Render and similar platforms**: add settings with the same names in the platform's environment variables (`NUXT_MAIL_SMTP_HOST`, `NUXT_MAIL_SMTP_PORT`, `NUXT_MAIL_SMTP_USER`, `NUXT_MAIL_SMTP_PASS`, `NUXT_MAIL_TO`, `NUXT_MAIL_FROM_EMAIL`).

If these aren't set, the site works normally; only the contact page says mail can't be sent right now.

---

## 6. Updating Artia

New Artia versions don't install themselves; you do it:

1. Download the new Artia version and unzip it into a **new** folder.
2. Move your own things from the old folder into it:
   - the whole `content/` folder
   - `site.config.json`
   - files you added to `public/` (such as your avatar)
   - `.env` (if you use the contact form)
   - if you use Option B, delete the `/content/` line from the new folder's `.gitignore` too
3. Run the launcher in the new folder (or deploy again). The first run downloads packages again and takes a few minutes.
4. Once everything looks right, you can delete the old folder.

If you changed Artia's own code or styles (files other than `site.config.json`), the new version doesn't carry your changes; you'll need to make them again. The settings format occasionally changes between versions; if the build reports a problem in `site.config.json`, fix it as the message says.
