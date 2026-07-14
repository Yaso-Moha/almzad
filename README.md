# المزاد — Al-Mazad

<div align="center">

**لعبة تحدٍّ عربية جماعية بأسلوب المزاد — فريقان، ٢١ فئة، ومئات الأسئلة.**

*An Arabic team trivia game with an auction-style bidding twist.*

[![Live Demo](https://img.shields.io/badge/Live-almzad.lovable.app-gold?style=for-the-badge)](https://almzad.lovable.app)
[![Built with Lovable](https://img.shields.io/badge/Built%20with-Lovable-ff4d8d?style=for-the-badge)](https://lovable.dev)
[![React](https://img.shields.io/badge/React-19-61dafb?style=for-the-badge&logo=react&logoColor=white)](https://react.dev)
[![TanStack Start](https://img.shields.io/badge/TanStack-Start-ff4154?style=for-the-badge)](https://tanstack.com/start)
[![Supabase](https://img.shields.io/badge/Backend-Supabase-3ecf8e?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com)

</div>

---

## 🎮 نبذة عن اللعبة / About

**المزاد** لعبة تحدٍّ ثقافية بين فريقين، تعتمد على المزايدة على الأسئلة قبل الإجابة. كل فريق يزايد بعدد الإجابات التي يستطيع ذكرها، والفائز بالمزاد يحاول تحقيق رهانه ليكسب النقاط.

**Al-Mazad** is a two-team Arabic trivia game built around an auction mechanic. Teams bid on how many correct answers they can name — win the bid, hit the number, and take the points.

## ✨ الميزات / Features

- 🏆 **وضعان للعب** — المزاد الكبير (Classic) والتحدي السريع (Lightning)
- 📚 **٢١ فئة** تغطي الرياضة، التاريخ، الجغرافيا، الأفلام، الطعام، والمزيد
- ⚡ **قدرات خاصة** — مضاعفة النقاط، خصم، تجميد الخصم، وسرقة السؤال
- 👨‍⚖️ **وضع الحكم** لإدارة النزاعات بين الفرق
- 🎯 **منع تكرار الأسئلة** لكل مستخدم عبر قاعدة البيانات
- 📊 **سجل المباريات** لحفظ نتائج آخر ٥٠ مباراة
- 🛠️ **لوحة إدارة كاملة** لإضافة وتعديل الأسئلة (Classic + Lightning)
- 🌙 **تصميم عربي أصيل** بألوان ذهبية-كحلية RTL

## 🕹️ طريقة اللعب / How to Play

### المزاد الكبير — Classic Mode
1. اختر من ٤ إلى ٦ فئات
2. الفرق تتناوب على اختيار الأسئلة من لوحة النقاط (٢٠٠ / ٤٠٠ / ٦٠٠)
3. المزايدة على عدد الإجابات — الأعلى يكسب حق الإجابة
4. تحقيق العدد المُزايَد عليه = النقاط كاملة، الفشل = نصف النقاط للخصم

### التحدي السريع — Lightning Mode
1. اختر من ٤ إلى ٦ فئات (٥ أسئلة لكل فئة، الحد الأدنى ٣٠ إجابة صحيحة)
2. لا مزايدة — إجابة مباشرة تحت ضغط الوقت
3. النقاط تُمنح حسب عدد الإجابات الصحيحة (٢٠٠ / ٤٠٠ / ٦٠٠)

## 🧰 التقنيات / Tech Stack

| Layer | Tech |
|---|---|
| Framework | **TanStack Start v1** (React 19 + SSR) |
| Build | **Vite 7** |
| Styling | **Tailwind CSS v4** with semantic design tokens |
| Backend | **Supabase** (Postgres + Auth + RLS) |
| State | **Zustand** with persistence |
| Deploy | **Cloudflare Workers** (via Lovable) |
| Language | **TypeScript** (strict) |

## 🚀 التشغيل محلياً / Local Development

```bash
# Install dependencies
bun install

# Copy environment variables
cp .env.example .env

# Start dev server
bun run dev
```

Open [http://localhost:8080](http://localhost:8080).

### Environment Variables

```
VITE_SUPABASE_URL=your-supabase-url
VITE_SUPABASE_PUBLISHABLE_KEY=your-anon-key
VITE_SUPABASE_PROJECT_ID=your-project-id
```

## 📁 هيكل المشروع / Project Structure

```
src/
├── routes/           # File-based routing (TanStack)
│   ├── __root.tsx    # Root layout & metadata
│   ├── index.tsx     # Home + setup + gameplay
│   ├── admin.tsx     # Admin dashboard
│   ├── auth.tsx      # Sign-in
│   └── history.tsx   # Match history
├── lib/
│   ├── game-store.ts # Zustand game state
│   ├── questions.ts  # Question fetching + caching
│   └── ...
├── integrations/
│   └── supabase/     # Auto-generated Supabase client
└── styles.css        # Tailwind + design tokens
```

## 🛡️ الأمان / Security

- Row-Level Security (RLS) مفعّل على كل جداول قاعدة البيانات
- الأدوار مخزّنة في جدول منفصل مع دالة `has_role` آمنة (SECURITY DEFINER)
- مفاتيح `service_role` غير مكشوفة للمتصفح أبداً

## 🤝 المساهمة / Contributing

Pull requests welcome. للمشاكل أو الاقتراحات، افتح Issue.

## 📄 الترخيص / License

MIT © 2026

---

<div align="center">

**Built with ❤️ using [Lovable](https://lovable.dev)**

</div>
