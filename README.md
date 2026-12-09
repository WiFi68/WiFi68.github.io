# Dusky

**A personal website by Catte / WiFi68.**  
**This repository is for the owner's use only. It is not a template, starter kit, or open-source project.**

> [!IMPORTANT]
> ## PLEASE DO NOT TOUCH THIS PROJECT.
>
> Do not fork, copy, modify, adapt, redistribute, mirror, republish, or reuse this website or any part of it without **explicit prior written permission from Catte / WiFi68**.
>
> Do not submit pull requests, commit changes, or propose edits to the site's content, design, code, translations, or assets. **Contributions are not accepted.** This repository exists only to maintain and publish the owner's personal website.

## About

Dusky is a personal corner of the internet for its owner's profile, interests, notes, boundaries, social links, and other personal content. The website is available in Portuguese and English.

- **Website:** <https://wifi68.github.io/>
- **English version:** <https://wifi68.github.io/en/index.html>
- **Repository:** <https://github.com/WiFi68/WiFi68.github.io>

## Project contents

- The Portuguese homepage and pages are in the repository root.
- `en/` contains the English pages.
- `style.css` contains the shared styles.
- `script.js` contains the site's interactive behavior.
- Image, icon, font, and other asset files support the website's appearance and functionality.
- `LOCATION-BACKGROUNDS.txt` records notes and credits for the location imagery.
- `games.js` refreshes the game artwork on the Portuguese and English game pages through the site's Cloudflare Worker and Roblox's official Thumbnails API. The HTML image URLs remain as fallbacks if the live lookup is unavailable.

## Ownership and permissions

The original writing, page content, code, visual design, and original assets created for Dusky are reserved to **Catte / WiFi68**. All rights are reserved unless the owner gives separate, explicit written permission.

No open-source license or reuse permission is granted by making this repository publicly viewable. Viewing the website or repository does not grant permission to copy, fork, modify, redistribute, or publish a derivative version.

Some third-party images, fonts, tools, and other materials may appear on the site. Those materials remain the property of their respective rights holders and are subject to their own terms. Their presence here does not grant permission to reuse them. Refer to `LOCATION-BACKGROUNDS.txt` for the site's location-image notes and credits.

## Technical notes

Dusky is a static website built with HTML, CSS, and JavaScript and published through GitHub Pages. The public pages are static HTML, CSS, and JavaScript hosted on GitHub Pages. Anonymous doodle submissions and moderation use a Cloudflare Worker backed by D1.

The primary typeface is the locally hosted Accanthis ADF Std family in `fonts/`; technical labels use a system monospace stack. The repository is maintained by the owner. Deployment and maintenance changes are handled by Catte / WiFi68 only.

---

**Dusky is personal. Please respect the boundary and leave the project untouched.**


## Visual direction

Dusky is a personal website, not a fictional facility interface or a reusable template. Its visual identity uses the Indigo Velvet (`#471B71`), Deep Lilac (`#7D53AC`), Onyx (`#0F0F0F`), and near-black (`#020202`) palette. Accanthis ADF Std is the site's signature typeface. The purple conehead motif is a small visual nod to the owner's Roblox avatar.

The home page loads the owner's current Roblox avatar through the existing Cloudflare Worker (`/roblox/3963165572`). If the lookup or image fails, the page displays the built-in purple-cone illustration instead.
