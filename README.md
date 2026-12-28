<picture>
  <source media="(prefers-color-scheme: dark) and (min-width: 1012px)" srcset="assets/en/hero-uv.svg">
  <source media="(prefers-color-scheme: dark) and (max-width: 1011px)" srcset="assets/en/hero-uv-small.svg">
  <source media="(max-width: 1011px)" srcset="assets/en/hero-day-small.svg">
  <img src="assets/en/hero-day.svg" width="100%" alt="An engraved certificate with a seal: this certifies that MRX7999 builds security tools, a coding agent and native Mac software, and answers for all of it with the key behind this seal.">
</picture>

<p align="right"><a href="README.ru.md">По-русски</a></p>

This is a working X.509 root, [`ca/root.pem`](ca/root.pem). Its SHA-256 shaped the seal, its ECDSA bytes drew the signature, and the fine print around the edge is the file itself. Switch GitHub to the [dark theme](https://github.com/settings/appearance) and the sheet goes under a UV lamp. A word is hidden in the paper: half of it shows by day, half under the lamp.

## Projects

<details>
<summary><picture><source media="(prefers-color-scheme: dark) and (min-width: 1012px)" srcset="assets/en/certscan-uv.svg"><source media="(prefers-color-scheme: dark) and (max-width: 1011px)" srcset="assets/en/certscan-uv-small.svg"><source media="(max-width: 1011px)" srcset="assets/en/certscan-day-small.svg"><img src="assets/en/certscan-day.svg" width="94%" align="middle" alt="certscan: the testssl.sh report in 0.11 s instead of 93, timed on loopback"></picture></summary>
<br>

[certscan](https://github.com/MRX7999/rust-cert-scan) checks a server's TLS and writes the report in the layout of testssl.sh 3.2.5: terminal, JSON, CSV or HTML. The TLS stack is built in, so there is no OpenSSL to install.

| Local test server | testssl.sh | certscan |
|---|---:|---:|
| TLS 1.2 and 1.3 | 93 s | 0.11 s |
| TLS 1.3 only | 78 s | 0.13 s |
| TLS 1.0 to 1.3, legacy suites | 223 s | 0.19 s |

Medians of three runs over loopback. Grades matched, and so did the severity of every finding both tools report. Over a real network the gap is smaller: github.com took certscan 5.7 s. It never sends the Heartbleed, CCS, Ticketbleed and ROBOT probes.

[Downloads](https://github.com/MRX7999/rust-cert-scan/releases/latest) · [Every difference from testssl.sh](https://github.com/MRX7999/rust-cert-scan/blob/main/docs/ANALYZER-COMPARISON.md)

</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark) and (min-width: 1012px)" srcset="assets/en/perplexicode-uv.svg"><source media="(prefers-color-scheme: dark) and (max-width: 1011px)" srcset="assets/en/perplexicode-uv-small.svg"><source media="(max-width: 1011px)" srcset="assets/en/perplexicode-day-small.svg"><img src="assets/en/perplexicode-day.svg" width="94%" align="middle" alt="PerplexiCode Kilo: a coding agent for VS Code and the terminal on a Perplexity plan, no API keys"></picture></summary>
<br>

[PerplexiCode Kilo](https://github.com/MRX7999/PerplexiCode-Kilo) is a Kilo Code-style agent for VS Code and Antigravity, with the same core in the terminal as `pcode`. It runs on a Perplexity Pro or Max subscription. Edits wait as a diff, each one leaves a checkpoint to return to, and a task can work in its own git worktree until you apply or discard it.

<p><img src="assets/shots/kilo-diff.webp" width="420" alt="The agent proposes an edit: a diff with Save and Reject buttons"></p>

```sh
code --install-extension MRX7999.perplexicode-kilo
```

[Open VSX](https://open-vsx.org/extension/MRX7999/perplexicode-kilo) · [Threat model](https://github.com/MRX7999/PerplexiCode-Kilo/blob/master/SECURITY.md)

</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark) and (min-width: 1012px)" srcset="assets/en/parrotdeck-uv.svg"><source media="(prefers-color-scheme: dark) and (max-width: 1011px)" srcset="assets/en/parrotdeck-uv-small.svg"><source media="(max-width: 1011px)" srcset="assets/en/parrotdeck-day-small.svg"><img src="assets/en/parrotdeck-day.svg" width="94%" align="middle" alt="ParrotDeck: Parrot OS in your own cloud account, opened from a Mac or iPad with a passkey"></picture></summary>
<br>

[ParrotDeck](https://github.com/MRX7999/ParrotDeck) creates a server in your DigitalOcean account, turns it into Parrot OS with Hyprland and opens the desktop in a native window. The app talks to DigitalOcean and to your server, with nothing in between. RDP opens on request for ten minutes, for one address, with a one-time password. If the direct route is blocked, the connection goes through Tor.

<p><img src="assets/shots/parrotdeck.webp" alt="Parrot OS desktop with Hyprland in the ParrotDeck window"></p>

Setup usually takes 15 to 30 minutes and runs on the server, so the app can be closed meanwhile.

[Downloads](https://github.com/MRX7999/ParrotDeck/releases/latest) · [Security](https://github.com/MRX7999/ParrotDeck/blob/main/docs/security.md)

</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark) and (min-width: 1012px)" srcset="assets/en/music-uv.svg"><source media="(prefers-color-scheme: dark) and (max-width: 1011px)" srcset="assets/en/music-uv-small.svg"><source media="(max-width: 1011px)" srcset="assets/en/music-day-small.svg"><img src="assets/en/music-day.svg" width="94%" align="middle" alt="AI Music Studio: writes a song, then lets you seat the band and choose the microphones"></picture></summary>
<br>

[AI Music Studio](https://github.com/MRX7999/AI-Music-Studio) gets a song from ACE-Step 1.5 on your Mac or from Suno through GPTunneL. Then you place the musicians in one of ten rooms, from a vocal booth to an arena, and choose from twelve microphone models. When you regenerate a part, everything outside it stays bit-exact.

<p><img src="assets/shots/music-stage.webp" alt="The Stage page: musicians and microphones on a scaled room plan"></p>

[Downloads](https://github.com/MRX7999/AI-Music-Studio/releases/latest)

</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark) and (min-width: 1012px)" srcset="assets/en/winmac-uv.svg"><source media="(prefers-color-scheme: dark) and (max-width: 1011px)" srcset="assets/en/winmac-uv-small.svg"><source media="(max-width: 1011px)" srcset="assets/en/winmac-day-small.svg"><img src="assets/en/winmac-day.svg" width="94%" align="middle" alt="WinMac Plus: story-mode trainer and save editor for GTA VI on Apple Silicon"></picture></summary>
<br>

[WinMac Plus](https://github.com/MRX7999/GTA6-WinMac-Plus) adds two apps to an existing WinMac-Plus install of GTA VI. The trainer has 329 vehicles and 106 weapons and items. The save editor offers 30 checkpoints and verifies a backup before it touches a slot. Unofficial, story mode only.

<p><img src="assets/shots/winmac-vehicles.webp" width="48%" alt="Trainer: vehicle search"> <img src="assets/shots/winmac-weapons.webp" width="48%" alt="Trainer: weapons and ammunition"></p>

<p><img src="assets/shots/winmac-saves.webp" alt="Save editor with the 34% checkpoint selected"></p>

[Downloads](https://github.com/MRX7999/GTA6-WinMac-Plus/releases/latest) · [Checkpoints](https://github.com/MRX7999/GTA6-WinMac-Plus/blob/main/docs/SAVES.md)

</details>

## Get signed

<!-- wall -->
<p>
<a href="https://github.com/MRX7999/MRX7999/issues/new?title=sign+me&body=Hidden+word+%28optional%29%3A+"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/en/next-0002-uv.svg"><img src="assets/en/next-0002-day.svg" width="132" alt="№ 0002: sign me"></picture></a>
<a href="issued/MRX7999"><picture><source media="(prefers-color-scheme: dark)" srcset="issued/MRX7999/stamp-683c357c-uv.svg"><img src="issued/MRX7999/stamp-683c357c-day.svg" width="132" alt="№ 0001 MRX7999"></picture></a>
</p>
<!-- /wall -->

Open an issue titled [`sign me`](https://github.com/MRX7999/MRX7999/issues/new?title=sign+me&body=Hidden+word+%28optional%29%3A+). In about a minute you have a certificate from this root for your GitHub account, and your stamp hangs here. Write the hidden word in the issue and the stamp gets a star.

<details>
<summary>What it publishes, how to check it, how to take it back</summary>
<br>

The certificate holds your login, the SSH key GitHub already shows at `github.com/LOGIN.keys` and two dates. It becomes a commit in this repository. If none of your keys fits, the desk makes one and discards the private half.

It lasts 47 days, the limit browsers have set for websites [from March 2029](https://cabforum.org/2025/04/11/ballot-sc081v3-introduce-schedule-of-reducing-validity-and-data-reuse-periods/). Two weeks before the end the same issue renews it, and the number stays yours.

An issue titled [`revoke`](https://github.com/MRX7999/MRX7999/issues/new?title=revoke) deletes your files and puts the serial on the [revocation list](ca/crl.pem). Older commits still contain them.

```sh
base=https://raw.githubusercontent.com/MRX7999/MRX7999/main
curl -sSfO $base/ca/root.pem -O $base/ca/crl.pem -O $base/issued/MRX7999/cert.pem
openssl verify -crl_check -CAfile root.pem -CRLfile crl.pem cert.pem
```

Please don't add the root to your system. It can vouch only for github.com addresses, and a [test](ca/desk.test.mjs) checks that a website certificate from it is refused, but nothing you use needs it. The rest is in [`ca/`](ca).

</details>

## Earlier

2026: [UTM importer](https://github.com/MRX7999/UTM_to_Parralels_importer), a script that moves UTM virtual machines to Parallels<br>
2024: [web_screenshot](https://github.com/MRX7999/web_screenshot), looks for admin pages on a list of domains and photographs their front pages, C++<br>
2024: [port scanner](https://github.com/MRX7999/FastHoneypotChecker) for lists of addresses, C++<br>
2022: [Ghopper](https://github.com/MRX7999/Ghopper), encrypts text with AES and Kuznyechik, C#<br>
2020: [Простой калькулятор лайт эдишен](https://github.com/MRX7999/StandratCalc), “simple calculator, lite edition”, C#. The oldest repository here
