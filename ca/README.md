# The MRX7999 root

A small certificate authority that signs GitHub accounts. A visitor opens an issue, a workflow reads it, issues the certificate, prints it and replies.

| File | |
|---|---|
| [`root.pem`](root.pem) | The root: ECDSA P-256, valid from 7 August 2018, the day the account was opened, to 31 December 9999, which is how X.509 writes [no end date](https://www.rfc-editor.org/rfc/rfc5280#section-4.1.2.5) |
| [`crl.pem`](crl.pem), [`crl.der`](crl.der) | Revoked serials. Signed again every Monday, valid for 30 days |
| [`register.json`](register.json) | Who holds which number |
| [`desk.mjs`](desk.mjs) | One round of the desk: read issues, sign or revoke, print, push, reply |
| [`requests.mjs`](requests.mjs), [`register.mjs`](register.mjs), [`pages.mjs`](pages.mjs) | What an issue may ask for, the bookkeeping, the texts |
| [`x509.mjs`](x509.mjs), [`ssh.mjs`](ssh.mjs) | Certificates and revocation lists written byte by byte; SSH keys turned into X.509 keys |
| [`mint.mjs`](mint.mjs) | Made the root, on the owner's Mac |

The pictures come from [`../press`](../press). They use no fonts and no libraries: the letters are outlines cut from four open typefaces, listed in [`OFL.txt`](../press/OFL.txt).

## What a signature says

Somebody logged in to GitHub as LOGIN opened an issue here on that day. The desk takes GitHub's word for the login and checks nothing else.

## What the root cannot do

Name constraints limit it to addresses on github.com, so a certificate for any other site is invalid even where the root is trusted. [`desk.test.mjs`](desk.test.mjs) signs one for google.com and checks that `openssl verify` refuses it.

The private key is a repository secret. The desk holds it in memory, needs no dependencies besides Node itself, and never writes the key to the runner's disk.

## Commands

```sh
node --test ca/desk.test.mjs    # needs openssl
node press/print.mjs coupons    # redraw the project strips from releases.json
node ca/desk.mjs --reprint      # redraw every sheet and stamp after a design change
```

The owner takes an account off the wall with an issue titled `revoke LOGIN`.
