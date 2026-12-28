# № 0001 · MRX7999

<picture><source media="(prefers-color-scheme: dark)" srcset="uv.svg"><img src="day.svg" width="846" alt="№ 0001 MRX7999"></picture>

| | |
|---|---|
| Account | https://github.com/MRX7999 |
| Key | made for this certificate, private half discarded |
| Serial | `683C357C29F63DD1B387C6CB2567ABBC` |
| Valid | 28 Dec 2026 to 13 Feb 2027 |
| Requested in | https://github.com/MRX7999/MRX7999/issues/1 |

Check it:

```sh
base=https://raw.githubusercontent.com/MRX7999/MRX7999/main
curl -sSfO $base/ca/root.pem -O $base/ca/crl.pem -O $base/issued/MRX7999/cert.pem
openssl verify -crl_check -CAfile root.pem -CRLfile crl.pem cert.pem
```

Renewal opens on 30 Jan 2027: the same issue again, the number stays.
