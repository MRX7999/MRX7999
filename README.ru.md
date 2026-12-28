<picture>
  <source media="(prefers-color-scheme: dark) and (min-width: 1012px)" srcset="assets/ru/hero-uv.svg">
  <source media="(prefers-color-scheme: dark) and (max-width: 1011px)" srcset="assets/ru/hero-uv-small.svg">
  <source media="(max-width: 1011px)" srcset="assets/ru/hero-day-small.svg">
  <img src="assets/ru/hero-day.svg" width="100%" alt="Гравированный сертификат с печатью: настоящим удостоверяется, что MRX7999 пишет инструменты безопасности, агента для кода и программы для Mac и за всё отвечает этим ключом.">
</picture>

<p align="right"><a href="README.md">In English</a></p>

Это рабочий корневой сертификат X.509, [`ca/root.pem`](ca/root.pem). Печать построена по его SHA-256, росчерк проведён по байтам подписи ECDSA, а микротекст по краю и есть сам файл. Переключите GitHub на [тёмную тему](https://github.com/settings/appearance), и лист окажется под ультрафиолетом. В бумаге спрятано слово: половина видна днём, половина под лампой.

## Проекты

<details>
<summary><picture><source media="(prefers-color-scheme: dark) and (min-width: 1012px)" srcset="assets/ru/certscan-uv.svg"><source media="(prefers-color-scheme: dark) and (max-width: 1011px)" srcset="assets/ru/certscan-uv-small.svg"><source media="(max-width: 1011px)" srcset="assets/ru/certscan-day-small.svg"><img src="assets/ru/certscan-day.svg" width="94%" align="middle" alt="certscan: отчёт testssl.sh за 0,11 с вместо 93, замер на loopback"></picture></summary>
<br>

[certscan](https://github.com/MRX7999/rust-cert-scan) проверяет TLS на сервере и пишет отчёт в формате testssl.sh 3.2.5: в терминал, JSON, CSV или HTML. Стек TLS встроен, OpenSSL ставить не нужно.

| Локальный тестовый сервер | testssl.sh | certscan |
|---|---:|---:|
| TLS 1.2 и 1.3 | 93 с | 0,11 с |
| Только TLS 1.3 | 78 с | 0,13 с |
| TLS 1.0–1.3, старые шифры | 223 с | 0,19 с |

Это медианы трёх запусков через loopback. Оценки совпали, как и серьёзность всех находок, которые есть в обоих отчётах. По настоящей сети разрыв меньше: github.com занял у certscan 5,7 с. Проверки Heartbleed, CCS, Ticketbleed и ROBOT он не отправляет.

[Скачать](https://github.com/MRX7999/rust-cert-scan/releases/latest) · [Все отличия от testssl.sh](https://github.com/MRX7999/rust-cert-scan/blob/main/docs/ANALYZER-COMPARISON.md)

</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark) and (min-width: 1012px)" srcset="assets/ru/perplexicode-uv.svg"><source media="(prefers-color-scheme: dark) and (max-width: 1011px)" srcset="assets/ru/perplexicode-uv-small.svg"><source media="(max-width: 1011px)" srcset="assets/ru/perplexicode-day-small.svg"><img src="assets/ru/perplexicode-day.svg" width="94%" align="middle" alt="PerplexiCode Kilo: агент для VS Code и терминала на подписке Perplexity, без ключей API"></picture></summary>
<br>

[PerplexiCode Kilo](https://github.com/MRX7999/PerplexiCode-Kilo) — агент в духе Kilo Code для VS Code и Antigravity, а в терминале то же ядро запускается как `pcode`. Работает на подписке Perplexity Pro или Max. Правки ждут вашего решения в виде диффа, после каждой остаётся точка возврата, а задачу можно запустить в отдельном git worktree и в конце применить или отбросить.

<p><img src="assets/shots/kilo-diff.webp" width="420" alt="Агент предлагает правку: дифф с кнопками Save и Reject"></p>

```sh
code --install-extension MRX7999.perplexicode-kilo
```

[Open VSX](https://open-vsx.org/extension/MRX7999/perplexicode-kilo) · [Модель угроз](https://github.com/MRX7999/PerplexiCode-Kilo/blob/master/SECURITY.md)

</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark) and (min-width: 1012px)" srcset="assets/ru/parrotdeck-uv.svg"><source media="(prefers-color-scheme: dark) and (max-width: 1011px)" srcset="assets/ru/parrotdeck-uv-small.svg"><source media="(max-width: 1011px)" srcset="assets/ru/parrotdeck-day-small.svg"><img src="assets/ru/parrotdeck-day.svg" width="94%" align="middle" alt="ParrotDeck: Parrot OS в вашем облаке, вход с Mac или iPad по ключу доступа"></picture></summary>
<br>

[ParrotDeck](https://github.com/MRX7999/ParrotDeck) создаёт сервер в вашем аккаунте DigitalOcean, превращает его в Parrot OS с Hyprland и открывает рабочий стол в обычном окне. Приложение общается только с DigitalOcean и с вашим сервером, посредников нет. RDP включается по запросу на десять минут, для одного адреса и с одноразовым паролем. Если прямой путь заблокирован, соединение идёт через Tor.

<p><img src="assets/shots/parrotdeck.webp" alt="Рабочий стол Parrot OS с Hyprland в окне ParrotDeck"></p>

Установка обычно занимает 15–30 минут и идёт на самом сервере, приложение на это время можно закрыть.

[Скачать](https://github.com/MRX7999/ParrotDeck/releases/latest) · [Безопасность](https://github.com/MRX7999/ParrotDeck/blob/main/docs/security.md)

</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark) and (min-width: 1012px)" srcset="assets/ru/music-uv.svg"><source media="(prefers-color-scheme: dark) and (max-width: 1011px)" srcset="assets/ru/music-uv-small.svg"><source media="(max-width: 1011px)" srcset="assets/ru/music-day-small.svg"><img src="assets/ru/music-day.svg" width="94%" align="middle" alt="AI Music Studio: пишет песню и даёт вам рассадить группу и выбрать микрофоны"></picture></summary>
<br>

[AI Music Studio](https://github.com/MRX7999/AI-Music-Studio) получает песню от ACE-Step 1.5 на вашем Mac или от Suno через GPTunneL. Дальше вы рассаживаете музыкантов в одном из десяти помещений, от вокальной кабины до арены, и выбираете из двенадцати моделей микрофонов. Если перегенерировать фрагмент, всё за его пределами останется прежним бит в бит.

<p><img src="assets/shots/music-stage.webp" alt="Страница Stage: музыканты и микрофоны на плане помещения в масштабе"></p>

[Скачать](https://github.com/MRX7999/AI-Music-Studio/releases/latest)

</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark) and (min-width: 1012px)" srcset="assets/ru/winmac-uv.svg"><source media="(prefers-color-scheme: dark) and (max-width: 1011px)" srcset="assets/ru/winmac-uv-small.svg"><source media="(max-width: 1011px)" srcset="assets/ru/winmac-day-small.svg"><img src="assets/ru/winmac-day.svg" width="94%" align="middle" alt="WinMac Plus: трейнер и редактор сохранений для сюжетного режима GTA VI на Apple Silicon"></picture></summary>
<br>

[WinMac Plus](https://github.com/MRX7999/GTA6-WinMac-Plus) добавляет к уже установленному WinMac-Plus с GTA VI две программы. В трейнере 329 машин и 106 видов оружия и предметов. Редактор сохранений предлагает 30 точек сюжета и проверяет резервную копию, прежде чем трогать слот. Проект неофициальный, только для сюжетного режима.

<p><img src="assets/shots/winmac-vehicles.webp" width="48%" alt="Трейнер: поиск машин"> <img src="assets/shots/winmac-weapons.webp" width="48%" alt="Трейнер: оружие и патроны"></p>

<p><img src="assets/shots/winmac-saves.webp" alt="Редактор сохранений, выбрана точка 34%"></p>

[Скачать](https://github.com/MRX7999/GTA6-WinMac-Plus/releases/latest) · [Точки сюжета](https://github.com/MRX7999/GTA6-WinMac-Plus/blob/main/docs/SAVES.md)

</details>

## Получить подпись

<!-- wall -->
<p>
<a href="https://github.com/MRX7999/MRX7999/issues/new?title=%D0%BF%D0%BE%D0%B4%D0%BF%D0%B8%D1%88%D0%B8%D1%82%D0%B5+%D0%BC%D0%B5%D0%BD%D1%8F&body=%D0%A1%D0%BF%D1%80%D1%8F%D1%82%D0%B0%D0%BD%D0%BD%D0%BE%D0%B5+%D1%81%D0%BB%D0%BE%D0%B2%D0%BE+%28%D0%BD%D0%B5%D0%BE%D0%B1%D1%8F%D0%B7%D0%B0%D1%82%D0%B5%D0%BB%D1%8C%D0%BD%D0%BE%29%3A+"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/ru/next-0002-uv.svg"><img src="assets/ru/next-0002-day.svg" width="132" alt="№ 0002: подпишите меня"></picture></a>
<a href="issued/MRX7999"><picture><source media="(prefers-color-scheme: dark)" srcset="issued/MRX7999/stamp-683c357c-uv.svg"><img src="issued/MRX7999/stamp-683c357c-day.svg" width="132" alt="№ 0001 MRX7999"></picture></a>
</p>
<!-- /wall -->

Создайте issue с заголовком [`подпишите меня`](https://github.com/MRX7999/MRX7999/issues/new?title=%D0%BF%D0%BE%D0%B4%D0%BF%D0%B8%D1%88%D0%B8%D1%82%D0%B5+%D0%BC%D0%B5%D0%BD%D1%8F&body=%D0%A1%D0%BF%D1%80%D1%8F%D1%82%D0%B0%D0%BD%D0%BD%D0%BE%D0%B5+%D1%81%D0%BB%D0%BE%D0%B2%D0%BE+%28%D0%BD%D0%B5%D0%BE%D0%B1%D1%8F%D0%B7%D0%B0%D1%82%D0%B5%D0%BB%D1%8C%D0%BD%D0%BE%29%3A+). Примерно через минуту у вас будет сертификат от этого корня на ваш аккаунт GitHub, а здесь повиснет ваша марка. Впишите в issue спрятанное слово, и на марке появится звезда.

<details>
<summary>Что станет публичным, как это проверить и как забрать обратно</summary>
<br>

В сертификате ваш логин, SSH-ключ, который GitHub и так показывает на `github.com/LOGIN.keys`, и две даты. Всё это становится коммитом в этом репозитории. Если подходящего ключа нет, скрипт создаст отдельный и уничтожит его закрытую половину.

Срок 47 дней: столько браузеры разрешат сертификатам сайтов [с марта 2029 года](https://cabforum.org/2025/04/11/ballot-sc081v3-introduce-schedule-of-reducing-validity-and-data-reuse-periods/). За две недели до конца тот же issue его продлевает, номер остаётся за вами.

Issue с заголовком [`отозвать`](https://github.com/MRX7999/MRX7999/issues/new?title=%D0%BE%D1%82%D0%BE%D0%B7%D0%B2%D0%B0%D1%82%D1%8C) удаляет ваши файлы и вносит серийный номер в [список отзыва](ca/crl.pem). В старых коммитах файлы останутся.

```sh
base=https://raw.githubusercontent.com/MRX7999/MRX7999/main
curl -sSfO $base/ca/root.pem -O $base/ca/crl.pem -O $base/issued/MRX7999/cert.pem
openssl verify -crl_check -CAfile root.pem -CRLfile crl.pem cert.pem
```

Добавлять этот корень в систему не нужно. Он может ручаться только за адреса на github.com, и [тест](ca/desk.test.mjs) проверяет, что сертификат сайта от него не принимается, но вашим программам он ни к чему. Остальное описано в [`ca/`](ca).

</details>

## Раньше

2026: [импорт из UTM](https://github.com/MRX7999/UTM_to_Parralels_importer), скрипт переносит виртуальные машины UTM в Parallels<br>
2024: [web_screenshot](https://github.com/MRX7999/web_screenshot), ищет админки по списку доменов и снимает их главные страницы, C++<br>
2024: [сканер портов](https://github.com/MRX7999/FastHoneypotChecker) для списков адресов, C++<br>
2022: [Ghopper](https://github.com/MRX7999/Ghopper), шифрует текст по AES и «Кузнечику», C#<br>
2020: [Простой калькулятор лайт эдишен](https://github.com/MRX7999/StandratCalc), C#, самый старый репозиторий здесь
