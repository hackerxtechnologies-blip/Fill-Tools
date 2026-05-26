# FileForge — Free File Management Tools

A privacy-first static website with free file tools that run entirely in your browser. No uploads to any server.

## Deploy to Netlify

**Important:** Deploy only this project folder (`File Converter`), not your user folder (`C:\Users\sride`).  
If Netlify shows "Index of sride/" with `.android`, `.ssh`, `Documents`, etc., you uploaded the wrong folder.

### Easiest: use the deploy zip

1. In this folder, use **`fileforge-netlify-deploy.zip`** (create it with the command below if missing).
2. Go to [app.netlify.com/drop](https://app.netlify.com/drop).
3. Drag **`fileforge-netlify-deploy.zip`** onto the page (not your whole user folder).

To recreate the zip in PowerShell:

```powershell
cd "d:\Myproject\File Converter"
Compress-Archive -Path index.html, css, js, netlify.toml -DestinationPath fileforge-netlify-deploy.zip -Force
```

### Or drag the project folder

Drag the **`File Converter`** folder (the one that contains `index.html` at the top level) to Netlify Drop.

### Or connect Git

1. Push **only** this `File Converter` folder as the repo root (so `index.html` is at the repo root).
2. Netlify → **Add new site** → **Import project**.
3. **Build command:** leave empty  
4. **Publish directory:** `.`
5. Deploy.

### Fix an existing wrong deploy

1. Netlify dashboard → your site → **Site configuration** → **Build & deploy**.
2. Set **Publish directory** to the folder that contains `index.html`, or redeploy with the zip above.
3. **Deploys** → **Trigger deploy** → **Clear cache and deploy site**.

## Local preview

Open `index.html` in a browser, or run a simple server:

```bash
npx serve .
```

## Tools included

- Image converter, compressor, resizer
- PDF merge, split, images to PDF
- ZIP creator
- JSON formatter, CSV to JSON
- Base64 encode/decode
- File hash (SHA-256, SHA-1)
- Text compare, word counter
- Batch file rename
- Byte unit converter
- QR code generator
- Strip image metadata

All processing happens locally in your browser.
