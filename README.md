# Weyoo Lavash Telegram Mini App

## Deploy (free HTTPS)

1. Create a public GitHub repository.
2. Push this folder to its `main` branch.
3. Open **Settings > Pages** and select **GitHub Actions** as the source.
4. Use the generated HTTPS URL in BotFather.

## BotFather

Set the Mini App URL with `/setdomain` or `/newapp`.
The Mini App is delivered by a Telegram bot backend through `sendData`, while real payments require a Telegram payment provider configured by the bot owner.

## Demo roles

- Owner: PIN `1234`, username `@meboburr`
- Admin: PIN `2345`
- Courier: PIN `3456`

Owner settings include delivery fee, discount percentage, card number/card owner and the admin PIN.
