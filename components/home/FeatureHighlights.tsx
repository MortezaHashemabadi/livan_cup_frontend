"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Check, Leaf, Zap } from "lucide-react";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

const checks = ["بررسی رنگ", "بررسی درز و دوخت", "بررسی بسته‌بندی"];

function CheckChips() {
  // active: چیپی که الان در حال بررسیه. وقتی برابر checks.length بشه، همه تیک خوردن
  const [active, setActive] = useState(0);

  useEffect(() => {
    const delay = active >= checks.length ? 2200 : 1500;
    const t = setTimeout(
      () => setActive((v) => (v >= checks.length ? 0 : v + 1)),
      delay
    );
    return () => clearTimeout(t);
  }, [active]);

  return (
    <ul className="flex flex-wrap gap-2">
      {checks.map((label, n) => {
        const done = active > n;
        const running = active === n;
        return (
          <li
            key={label}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-500 ${
              done
                ? "bg-emerald-50 text-emerald-700"
                : running
                ? "bg-cobalt/10 text-cobalt ring-1 ring-cobalt/30"
                : "bg-secondary text-muted-foreground/60"
            }`}
          >
            {done ? (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 18 }}
              >
                <Check className="h-3.5 w-3.5" />
              </motion.span>
            ) : running ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <span className="h-3.5 w-3.5 rounded-full border border-current opacity-40" />
            )}
            {label}
          </li>
        );
      })}
    </ul>
  );
}

// ───────────── آدرس عکس‌ها ─────────────
const CUP_IMG = "/test.png"; // PNG/WebP شفاف از لیوان چاپ‌شده
const BAG_IMG = "/orange.png"; // PNG/WebP شفاف از بگ پارچه‌ای (دسته‌ی بالا)
// ───────────────────────────────────────

const fade = (i: number) => ({
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.5, delay: i * 0.07 },
});

// overflow-hidden نداره؛ هر کارت برای افکت‌های داخلی خودش لایه‌ی clip دارد
const card =
  "group relative rounded-[32px] p-6 md:p-7 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg";

// لایه‌ی clip برای المان‌های تزئینی داخل کارت
const clip =
  "pointer-events-none absolute inset-0 overflow-hidden rounded-[32px]";

const steps = ["تأیید طرح", "چاپ", "تولید و مونتاژ", "کنترل و ارسال"];

export default function WhyBagCup() {
  return (
    <section className="pb-56 pt-24 md:pb-64 md:pt-32">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <motion.div {...fade(0)} className="mb-24 max-w-2xl md:mb-32">
          <p className="mb-4 text-sm font-semibold text-cobalt">چرا بگ کاپ؟</p>
          <h2 className="font-display text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">
            ساخته شده برای برندهایی
            <br />
            که جزئیات براشون مهمه
          </h2>
        </motion.div>

        {/* ۴ ستون × ۳ ردیف = ۱۲ خانه، چیدمان صریح و بدون حفره */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4 md:auto-rows-[280px]">
          {/* ۱) ۲×۱ — طرح اختصاصی + لیوان بیرون‌زده */}
          <motion.div
            {...fade(1)}
            className={`${card} flex flex-col justify-between bg-soft-blue md:col-span-2 md:col-start-1 md:row-start-1 md:z-20`}
          >
            <div className={clip}>
              <div className="absolute -bottom-10 -left-10 h-48 w-48 rounded-full bg-white/50 blur-3xl" />
            </div>

            <div className="relative z-10 md:max-w-[60%]">
              <p className="mb-2 text-sm font-semibold text-cobalt">
                طراحی اختصاصی
              </p>
              <h3 className="mb-2 font-heading text-xl font-bold md:text-2xl">
                طرح خودت، روی لیوان و بگ خودت
              </h3>
              <p className="text-sm leading-relaxed text-foreground/70">
                لوگو یا ایده‌ات رو بده؛ طراح هوش مصنوعی چند طرح آماده می‌کنه و
                قبل از تولید نتیجه رو می‌بینی.
              </p>
            </div>

            {/* لیوان: موقعیت روی div بیرونی، انیمیشن روی خود عکس */}
            <div className="pointer-events-none absolute -top-16 left-4 z-30 md:-top-20 md:left-8">
              <motion.img
                src={CUP_IMG}
                alt="لیوان کاغذی چاپ‌شده با طرح اختصاصی"
                initial={{ opacity: 0, y: 30, rotate: 0 }}
                whileInView={{ opacity: 1, y: 0, rotate: 8 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, delay: 0.3, ease: "easeOut" }}
                className="w-28 select-none drop-shadow-[0_24px_20px_rgba(0,0,0,0.28)] md:w-44"
              />
            </div>

            <Link href="/designer" className="relative z-10 mt-4 self-start">
              <Button className="rounded-full bg-cobalt px-6 text-white hover:bg-cobalt-hover">
                امتحان طراح هوش مصنوعی
                <ArrowLeft className="mr-2 h-4 w-4" />
              </Button>
            </Link>
          </motion.div>

          {/* ۲) ۲×۱ — اولتراسونیک */}
          <motion.div
            {...fade(2)}
            className={`${card} flex flex-col justify-between bg-cobalt text-white md:col-span-2 md:col-start-3 md:row-start-1`}
          >

            <span className="relative w-fit rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              تکنولوژی اولتراسونیک · لیوان کاغذی
            </span>
            <div className="relative max-w-md">
              <h3 className="mb-2 font-heading text-2xl font-bold">
                بدون چسب، بدون بو، بدون چکه
              </h3>
              <p className="text-sm leading-relaxed text-white/75">
                درز لیوان با فرکانس اولتراسونیک جوش می‌خوره، نه چسب. مقاوم‌تر در
                برابر نوشیدنی داغ و بدون بوی نامطبوع.
              </p>
            </div>
          </motion.div>

          {/* ۳) ۱×۲ — سرعت و مراحل (کارت بلند) */}
          <motion.div
            {...fade(3)}
            className={`${card} flex flex-col justify-between bg-foreground text-background md:col-start-1 md:row-span-2 md:row-start-2`}
          >
            <div className={clip}>
              <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-cobalt/40 blur-3xl" />
              <div className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-soft-peach/10 blur-3xl" />
            </div>

            <Zap className="relative h-5 w-5 text-soft-peach" />

            <div className="relative">
              {/* TODO: عدد واقعی زمان تحویل */}
              <p className="font-display text-6xl font-extrabold leading-none">
                <bdi dir="ltr">۷–۱۰</bdi>
              </p>
              <p className="mt-2 font-heading text-lg font-bold">
                روز کاری تا تحویل
              </p>
              <p className="mt-1 text-xs text-background/50">
                بعد از تأیید طرح
              </p>

              <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-white/15">
                <motion.div
                  className="h-full rounded-full bg-soft-peach"
                  initial={{ width: "0%" }}
                  whileInView={{ width: "100%" }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.6, delay: 0.4, ease: "easeOut" }}
                />
              </div>

              <ul className="mt-6 space-y-3">
                {steps.map((s, n) => (
                  <motion.li
                    key={s}
                    initial={{ opacity: 0, x: 10 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.5 + n * 0.15 }}
                    className="flex items-center gap-3 text-sm text-background/80"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-xs font-bold text-soft-peach">
                      {n + 1}
                    </span>
                    {s}
                  </motion.li>
                ))}
              </ul>
            </div>
          </motion.div>

          {/* ۴) ۱×۱ — متریال: کاغذ برای لیوان، پارچه برای بگ */}
          <motion.div
            {...fade(4)}
            className={`${card} flex flex-col justify-between bg-soft-peach md:col-start-2 md:row-start-2`}
          >
            <div className={clip}>
              {/* ورق‌های کاغذ */}
              <div className="absolute right-6 top-6 h-14 w-12">
                {[
                  { r: -12, c: "bg-white/50", y: 0 },
                  { r: -3, c: "bg-white/75", y: 5 },
                  { r: 7, c: "bg-white", y: 10 },
                ].map((s, n) => (
                  <div
                    key={n}
                    className={`absolute inset-0 rounded-md shadow-sm ${s.c}`}
                    style={{
                      transform: `rotate(${s.r}deg) translateY(${s.y}px)`,
                    }}
                  />
                ))}
              </div>
              {/* نمونه‌ی بافت پارچه */}
              <div
                className="absolute left-6 top-6 h-14 w-14 rotate-6 rounded-md border border-white/60 shadow-sm"
                style={{
                  backgroundColor: "#e8683c",
                  backgroundImage:
                    "repeating-linear-gradient(0deg, rgba(255,255,255,0.22) 0 1px, transparent 1px 4px), repeating-linear-gradient(90deg, rgba(255,255,255,0.22) 0 1px, transparent 1px 4px)",
                }}
              />
            </div>

            <div />
            <div className="relative">
              <h3 className="mb-2 font-heading text-lg font-bold">
                متریال انتخاب‌شده
              </h3>
              <ul className="space-y-1.5 text-sm text-foreground/70">
                <li>
                  <span className="font-semibold text-foreground">لیوان:</span>{" "}
                  کاغذ ممتاز روسی
                </li>
                <li>
                  <span className="font-semibold text-foreground">بگ:</span>{" "}
                  پارچه‌ی باکیفیت
                </li>
              </ul>
            </div>
          </motion.div>

          {/* ۵) ۲×۱ — درجه غذایی + محیط‌زیست (برگ وسط کادر) */}
          <motion.div
            {...fade(5)}
            className={`${card} flex flex-col justify-between bg-pale-mint/50 md:col-span-2 md:col-start-3 md:row-start-2`}
          >
            <div className={clip}>
              {/* دایره‌ی روشن پشت برگ */}
              <div className="absolute left-6 top-1/2 h-48 w-48 -translate-y-1/2 rounded-full bg-white/60 md:left-10" />
            </div>

            {/* برگ: وسط-چپ کارت، با تاب‌خوردن خیلی آروم */}
            <div className="pointer-events-none absolute left-6 top-1/2 flex h-48 w-48 -translate-y-1/2 items-center justify-center md:left-10">
              <motion.div
                animate={{ rotate: [-6, 6, -6] }}
                transition={{
                  duration: 7,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              >
                <Leaf
                  strokeWidth={1.25}
                  className="h-28 w-28 text-emerald-600/70 md:h-32 md:w-32"
                />
              </motion.div>
            </div>

            <div className="relative flex flex-wrap justify-start gap-2">
              {["مواد درجه غذایی", "قابل بازیافت", "بدون بوی نامطبوع"].map(
                (t) => (
                  <span
                    key={t}
                    className="rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-emerald-700"
                  >
                    {t}
                  </span>
                ),
              )}
            </div>
            <div className="relative max-w-[60%]">
              <h3 className="mb-1.5 font-heading text-xl font-bold">
                ایمن برای غذا، مهربون با طبیعت
              </h3>
              <p className="text-sm leading-relaxed text-foreground/60">
                مواد درجه غذایی برای تماس مستقیم، و مواد بازیافتی با اثر کمتر
                روی محیط‌زیست.
              </p>
            </div>
          </motion.div>

          {/* ۶) ۳×۱ — چاپ و کنترل کیفیت + بگ آویزون از لبه‌ی پایین */}
          {/* ۶) ۳×۱ — چاپ و کنترل کیفیت + بگ آویزون از دکمه */}
          <motion.div
            {...fade(6)}
            className={`${card} flex flex-col justify-between gap-5 border border-border/60 bg-white md:col-span-3 md:col-start-2 md:row-start-3 md:z-20`}
          >
            {/* عنوان و توضیح */}
            <div className="relative">
              <h3 className="mb-1.5 font-heading text-xl font-bold">
                چاپ دقیق روی لیوان و بگ، کنترل قبل از ارسال
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                رنگ‌های زنده و جزئیات واضح؛ هر سفارش قبل از ارسال بررسی میشه.
              </p>
            </div>

            {/* نوار تست رنگ: طیف کامل + نمونه‌های CMYK + خط اسکن */}
            <div className="relative">
              <div className="relative h-12 overflow-hidden rounded-2xl ring-1 ring-black/5">
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(90deg,#00aeef 0%,#2e3192 18%,#ec008c 36%,#ed1c24 52%,#f7941d 66%,#fff200 80%,#39b54a 100%)",
                  }}
                />
                
              </div>
              <div className="mt-2 flex items-center gap-1.5">
                {["#00aeef", "#ec008c", "#fff200", "#231f20"].map((c) => (
                  <span
                    key={c}
                    className="h-3 w-3 rounded-full border border-black/10"
                    style={{ backgroundColor: c }}
                  />
                ))}
                <span className="mr-1 text-[11px] text-muted-foreground">
                  تطبیق رنگ با فایل طرح شما
                </span>
              </div>
            </div>

            {/* چیپ‌های بررسی + دکمه‌ی فلش (لنگر بگ) */}
            <div className="relative flex items-center justify-between gap-4">
              <CheckChips />

              <div className="relative shrink-0">
                <Link href="/quality">
                  <Button
                    variant="outline"
                    size="icon"
                    className="relative z-10 h-11 w-11 rounded-full bg-white"
                    aria-label="جزئیات کیفیت تولید"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                </Link>

                {/* بگ: از زیر دکمه آویزونه و بیرون از کارت می‌افته */}
                {/* بگ: ریسمون مستقیم از لبه‌ی پایین دکمه شروع میشه */}
                <div className="pointer-events-none absolute left-1/2 top-[calc(100%-1px)] z-30 -translate-x-1/2">
                  <motion.div
                    className="flex origin-top flex-col items-center"
                    initial={{ rotate: -1.5 }}
                    animate={{ rotate: [-1.5, 1.5, -1.5] }}
                    transition={{
                      duration: 8,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                  >
                    {/* ریسمون: بدون گیره و بدون دایره */}
                    <span className="block h-16 w-0.5 shrink-0 bg-foreground/50 md:h-20" />
                    <img
                      src={BAG_IMG}
                      alt="بگ پارچه‌ای چاپ‌شده"
                      className="-mt-1 w-32 max-w-none shrink-0 select-none drop-shadow-[0_22px_18px_rgba(0,0,0,0.25)] md:w-44"
                    />
                  </motion.div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
