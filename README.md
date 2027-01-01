# Dusky

**A personal website by Dusky / WiFi68.**  
**This is my public repository for maintaining and publishing my personal website. It is not offered as a template, starter kit, or open-source project.**

> [!IMPORTANT]
> ## PLEASE DO NOT TOUCH THIS PROJECT.
>
> I maintain this project solely for my personal use. External contributions are not accepted.
>
> Please do not fork, copy, modify, adapt, redistribute, mirror, republish, or reuse this website or any part of it without **my explicit prior written permission**, except where permissions are expressly granted by the platform's Terms of Service.
>
> Do not submit pull requests, unsolicited edits, or proposals to change my site's content, design, code, translations, or assets.
>
> This repository exists exclusively to maintain and publish my personal website.

> [!NOTE]
> **About GitHub's platform permissions**
>
> Because this repository is public, GitHub's Terms of Service allow other users to view and fork it through GitHub. This README expresses my preference that the project not be forked or reused, but it cannot disable GitHub's built-in forking functionality or override permissions granted by GitHub's Terms of Service.
>
> This platform permission does not constitute an open-source license or blanket permission to republish the project elsewhere.

## About

Dusky is my personal corner of the internet, featuring my profile, interests, notes, boundaries, social links, and other personal content. The website is available in Portuguese and English.

- **Website:** <https://wifi68.github.io/>
- **English version:** <https://wifi68.github.io/en/index.html>
- **Repository:** <https://github.com/WiFi68/WiFi68.github.io>

## Project contents

- The Portuguese homepage and pages are in the repository root.
- `en/` contains the English pages.
- `site.css` contains the single shared monochrome design system and locally hosted font definitions.
- `script.js` contains the site's interactive behavior.
- Image, icon, font, and other asset files support the website's appearance and functionality.
- `LOCATION-BACKGROUNDS.txt` records notes and credits for the location imagery.
- `games.js` refreshes the game artwork on my Portuguese and English game pages through my Cloudflare Worker and Roblox's official Thumbnails API. The HTML image URLs remain as fallbacks if the live lookup is unavailable.

## Ownership and permissions

The original writing, page content, code, visual design, and original assets I created for Dusky belong to **me, Dusky / WiFi68**. All rights are reserved unless I give separate, explicit written permission.

I do not provide an open-source license or general reuse permission by making this repository publicly viewable. Viewing my website or repository does not grant permission to copy, adapt, redistribute, or publish a derivative version beyond the permissions granted through GitHub's platform.

Some third-party images, fonts, tools, and other materials may appear on my site. Those materials remain the property of their respective rights holders and are subject to their own terms. Their presence here does not grant permission to reuse them. Refer to `LOCATION-BACKGROUNDS.txt` for my site's location-image notes and credits.

## Technical notes

Dusky's public pages are static HTML, CSS, and JavaScript hosted on GitHub Pages. Public doodle submissions and moderation are handled by a Cloudflare Worker backed by D1. No build step is required.

The primary typeface is the locally hosted Accanthis ADF Std family in `fonts/`; technical labels use a system monospace stack.

I maintain this repository and its deployment exclusively. External maintenance contributions are not accepted.

## Visual direction

Dusky is my personal website, not a fictional facility interface or a reusable template. Its visual identity is monochrome: near-black, charcoal, graphite, grey, and off-white. Accanthis ADF Std is the site's signature typeface. The conehead motif is a small visual nod to my Roblox avatar.

The home page loads my current Roblox avatar through the existing Cloudflare Worker (`/roblox/3963165572`). If the lookup or image fails, the page displays the built-in purple-cone illustration instead.

---

**Dusky is personal. Please respect my boundaries and leave my project untouched.**
