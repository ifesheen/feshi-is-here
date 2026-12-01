# آپلود روی GitHub Pages

این پوشه همان سایت «Feshi is here» است (تونل، About با ویدیوی نقشه‌راه، Contact و فهرست Works نمونه). همه‌ی مسیرها نسبی‌اند، پس زیر هر آدرسی کار می‌کند.

## راه ساده (از مرورگر)
1. در github.com وارد حساب خودت شو و **New repository** را بزن (مثلاً نام: `feshi-is-here`، حالت **Public**).
2. در صفحه‌ی repo روی **uploading an existing file** بزن و **همه‌ی محتوای این پوشه** را (نه خود پوشه را) بکش داخلش. فایل `.nojekyll` را هم اضافه کن (اگر نشان داده نشد، در Finder با Cmd+Shift+. فایل‌های مخفی را نشان بده).
3. **Commit changes** را بزن.
4. **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: main / (root) → Save.**
5. بعد از ۱ تا ۲ دقیقه لینک می‌آید: `https://USERNAME.github.io/feshi-is-here/`

## راه ترمینال
```sh
cd github-pages
git init -b main
git add -A && git commit -m "Feshi is here"
git remote add origin https://github.com/USERNAME/feshi-is-here.git
git push -u origin main
```
(ورود به حساب GitHub با خودت است.)

## قبل از عمومی کردن
- ایمیل (`ifesheen@gmail.com`) و لینک LinkedIn در سایت دیده می‌شود.
- عکس‌های قفسه (LEGO، Netflix، Mario) و ویدیوی نقشه‌راه (الهام‌گرفته از ماریو) مال برندهای دیگرند؛ برای مسابقه قوانینش را چک کن.
- پروژه‌های تونل و فهرست Works نمونه‌اند، نه کار واقعی تو.
- گالری سه‌بعدی Works (Orb/Stretch/Dust/Calm) در این بسته نیست، چون محتوایش کار طراح دیگری است.
