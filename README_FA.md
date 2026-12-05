# سایت Feshi is here روی GitHub Pages

کل سایت (تونل، About با ویدیوی نقشه‌راه، Contact، صفحه‌ی نسخه‌های صدا و گالری Works با هر چهار حالت) در این پوشه است.
بخش Works در پوشه‌ی `gallery/` است و از صفحه‌ی اول با منوی Works باز می‌شود.

## آپلود
1. در github.com یک repo خالی بساز (Public؛ برای Pages رایگان لازم است).
2. در ترمینال، داخل همین پوشه:
```sh
git remote add origin https://github.com/USERNAME/REPO.git
git push -u origin main
```
3. Settings ← Pages ← Source: Deploy from a branch ← main / (root) ← Save.
4. بعد از یکی دو دقیقه: `https://USERNAME.github.io/REPO/`

## نکته‌ها
- محتوای تونل و گالری Works پروژه‌های خود توست (از case-assets/make-content.py ساخته می‌شود).
- ایمیل و لینک‌ها عمومی می‌شوند. لینک Telegram و Behance را در `data.js` (SITE.links) پر کن.
