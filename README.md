# Anushri & Niranjan: wedding site

## Run it on your computer
```bash
python3 server.py
```
Open http://localhost:8000. Test replies are saved in `data/responses.csv`.

## Music
The file is set by `music` in `site/config.js`. It starts on the guest's first tap on the card
and stops when they move to the homepage. Use a recording you're allowed to put on a website.

## What to edit
- `site/config.js`: date, venue, map link, card photos, agenda, phase
- `site/styles.css`: colours (top of the file)
- `site/photos/`: photos. For the pull-out card, add yours and list them in `stripPhotos`.
- `gifs` in `site/config.js`: the Tenor GIFs. They load from tenor.com, so guests need it to be reachable.

## Deploy (later, on your personal accounts, from a personal device)
1. **Sheet.** Create a Google Sheet. Do not share it. Open Extensions > Apps Script,
   paste in `apps-script/Code.gs`, save, choose `setup` and press Run.
2. **Backend.** Deploy > New deployment > Web app. Execute as **Me**, access **Anyone**.
3. **Connect.** Put the web app URL in `apiUrl` in `site/config.js`.
4. **Site.** Upload **only the `site/` folder** to a static host (Netlify, Cloudflare Pages
   and similar). Never upload `data/`.

After changing `Code.gs`, use Deploy > Manage deployments > Edit > New version.

## Export replies
In the Sheet: File > Download > Excel or CSV. There is one line per phone number; editing a reply
updates it. Nothing emails you, so check the `note` column now and then.

## Add the "About us" section later
Set `phase: "wedding"` in `site/config.js` and upload `site/` again.
Preview it locally with `?preview=wedding`.

## Know before you share
- There are no invite codes. Anyone who has the link can see the page and agenda, and can reply.
- Someone who knows a guest's phone number and first name can see and change that guest's reply.
- `noindex` only asks search engines to stay away.
