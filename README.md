# Dusky

**A personal website by Dusky / WiFi68.**  
**This is the public repository used by the owner to maintain and publish a personal website. It is not offered as a template, starter kit, or open-source project.**

> [!IMPORTANT]
> ## PLEASE DO NOT TOUCH THIS PROJECT.
>
> This project is maintained solely by Dusky / WiFi68. External contributions are not accepted.
>
> Please do not fork, copy, modify, adapt, redistribute, mirror, republish, or reuse this website or any part of it without **explicit prior written permission from Dusky / WiFi68**, except where permissions are expressly granted by the platform's Terms of Service.
>
> Do not submit pull requests, unsolicited edits, or proposals to change the site's content, design, code, translations, or assets.
>
> This repository exists exclusively to maintain and publish the owner's personal website.

> [!NOTE]
> **About GitHub's platform permissions**
>
> Because this repository is public, GitHub's Terms of Service allow other users to view and fork it through GitHub. This README expresses the owner's preference that the project not be forked or reused, but it cannot disable GitHub's built-in forking functionality or override permissions granted by GitHub's Terms of Service.
>
> This platform permission does not constitute an open-source license or blanket permission to republish the project elsewhere.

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

The original writing, page content, code, visual design, and original assets created for Dusky belong to **Dusky / WiFi68**. All rights are reserved unless the owner gives separate, explicit written permission.

No open-source license or general reuse permission is granted by making this repository publicly viewable. Viewing the website or repository does not grant permission to copy, adapt, redistribute, or publish a derivative version beyond the permissions granted through GitHub's platform.

Some third-party images, fonts, tools, and other materials may appear on the site. Those materials remain the property of their respective rights holders and are subject to their own terms. Their presence here does not grant permission to reuse them. Refer to `LOCATION-BACKGROUNDS.txt` for the site's location-image notes and credits.

## Technical notes

Dusky's public pages are static HTML, CSS, and JavaScript hosted on GitHub Pages. Public doodle submissions and moderation are handled by a Cloudflare Worker backed by D1. No build step is required.

The primary typeface is the locally hosted Accanthis ADF Std family in `fonts/`; technical labels use a system monospace stack.

The repository and its deployment are maintained exclusively by Dusky / WiFi68. External maintenance contributions are not accepted.

## Visual direction

Dusky is a personal website, not a fictional facility interface or a reusable template. Its visual identity uses the Indigo Velvet (`#471B71`), Deep Lilac (`#7D53AC`), Onyx (`#0F0F0F`), and near-black (`#020202`) palette. Accanthis ADF Std is the site's signature typeface. The purple conehead motif is a small visual nod to the owner's Roblox avatar.

The home page loads the owner's current Roblox avatar through the existing Cloudflare Worker (`/roblox/3963165572`). If the lookup or image fails, the page displays the built-in purple-cone illustration instead.

---

**Dusky is personal. Please respect the boundary and leave the project untouched.**
