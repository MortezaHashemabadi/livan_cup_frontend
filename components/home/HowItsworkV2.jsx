"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Users, FileImage, Check, Truck } from "lucide-react";

const toFa = (n: number) => n.toLocaleString("fa-IR", { useGrouping: false });

// مدت فعال بودن هر مرحله (میلی‌ثانیه). هر کدوم رو جدا تنظیم کن
const DURATIONS = [3200, 6500, 5500, 4500];

/* ───── مرحله ۱: انتخاب محصول ───── */
function PickPreview({ active }: { active: boolean }) {
  const items = ["لیوان کاغذی", "بگ پارچه‌ای"];
  const [sel, setSel] = useState(0);

  useEffect(() => {
    if (!active) return;
    setSel(0);
    const t = setInterval(() => setSel((v) => (v + 1) % items.length), 1500);
    return () => clearInterval(t);
  }, [active]);

  return (
    <div className="flex flex-wrap gap-2">
      {items.map((t, i) => (
        <button
          key={t}
          onClick={() => setSel(i)}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-300 ${
            sel === i
              ? "bg-cobalt text-white"
              : "bg-secondary text-muted-foreground hover:bg-secondary/70"
          } ${active && sel === i ? "scale-105" : ""}`}
        >
          {t}
        </button>
      ))}
    </div>
  );
}

/* ───── مرحله ۲: پیام چت ───── */
const MESSAGE =
  "سلام، یه کافه‌ی کوچیک دارم. دوست دارم لیوان‌هام حس گرم و صمیمی داشته باشن، با رنگ قهوه‌ای و یه لوگوی ساده.";

function PromptPreview({ active }: { active: boolean }) {
  const [n, setN] = useState(0);

  useEffect(() => {
    if (!active) return;
    setN(0);
    const t = setInterval(
      () => setN((v) => Math.min(v + 1, MESSAGE.length)),
      45,
    );
    return () => clearInterval(t);
  }, [active]);

  const shown = active ? MESSAGE.slice(0, n) : MESSAGE;
  const typing = active && n < MESSAGE.length;

  return (
    <div className="min-h-[120px]">
      <div className="mb-2 flex items-center gap-2 text-[11px] text-muted-foreground">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-cobalt/10 text-[10px] font-bold text-cobalt">
          ش
        </span>
        شما
      </div>
      <div className="rounded-2xl rounded-tr-sm bg-white p-3 text-xs leading-6 text-foreground/80 shadow-sm">
        {shown}
        {typing && (
          <span className="mr-0.5 inline-block h-3.5 w-px animate-pulse bg-cobalt align-middle" />
        )}
      </div>
    </div>
  );
}

/* ───── مرحله ۳: سه راه ───── */
const ways = [
  {
    icon: Users,
    label: "تماس با کارشناسان ما",
    desc: "تیم ما برات طرح می‌زنه.",
  },
  { icon: Sparkles, label: "هوش مصنوعی", desc: "در چند ثانیه طرح بساز." },
  { icon: FileImage, label: "طرح آماده", desc: "فایل خودت رو آپلود کن." },
];

function WaysPreview({ active }: { active: boolean }) {
  const [sel, setSel] = useState(0);

  useEffect(() => {
    if (!active) return;
    setSel(0);
    const t = setInterval(() => setSel((v) => (v + 1) % ways.length), 1700);
    return () => clearInterval(t);
  }, [active]);

  const W = ways[sel];
  return (
    <div>
      <div className="flex gap-1.5 rounded-full bg-secondary p-1">
        {ways.map((w, i) => (
          <button
            key={w.label}
            onClick={() => setSel(i)}
            aria-label={w.label}
            className={`flex flex-1 items-center justify-center rounded-full py-1.5 transition-all ${
              sel === i ? "bg-white shadow-sm" : "opacity-50 hover:opacity-80"
            }`}
          >
            <w.icon className="h-4 w-4 text-cobalt" />
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={W.label}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
          className="mt-3"
        >
          <p className="text-xs font-bold">{W.label}</p>
          <p className="text-xs text-muted-foreground">{W.desc}</p>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* ───── مرحله ۴: تأیید و ارسال ───── */
function ShipPreview({ active }: { active: boolean }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100">
          <Check className="h-3 w-3" />
        </span>
        طرح تأیید شد
      </div>
      <div className="flex items-center gap-2">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
          <motion.div
            key={active ? "run" : "idle"}
            className="h-full rounded-full bg-cobalt"
            initial={{ width: active ? "0%" : "100%" }}
            animate={{ width: "100%" }}
            transition={{
              duration: active ? DURATIONS[3] / 1000 - 0.6 : 0,
              ease: "easeOut",
            }}
          />
        </div>
        <Truck className="h-7 w-7 shrink-0 scale-x-[-1] text-cobalt" />
      </div>
    </div>
  );
}

const steps = [
  {
    title: "محصولت رو انتخاب کن",
    desc: "اندازه، جنس و ساختار مناسب رو از کاتالوگ انتخاب کن.",
    Preview: PickPreview,
  },
  {
    title: "طرحت رو توصیف کن",
    desc: "رنگ، الگو و حس کلی رو بگو؛ بقیه‌ش با ما.",
    Preview: PromptPreview,
  },
  {
    title: "طرح رو بساز یا تحویل بده",
    desc: "هر کدوم از این سه راه رو که راحت‌تری انتخاب کن.",
    Preview: WaysPreview,
  },
  {
    title: "سفارش تولید بده",
    desc: "طرح نهایی رو تأیید کن تا مستقیم بره به خط تولید.",
    Preview: ShipPreview,
  },
];

export default function HowItWorks() {
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);
  const [inView, setInView] = useState(false);

  // پیشروی خودکار با زمان مخصوص هر مرحله
  useEffect(() => {
    if (hovered !== null || !inView) return;
    const t = setTimeout(
      () => setActive((v) => (v + 1) % steps.length),
      DURATIONS[active],
    );
    return () => clearTimeout(t);
  }, [active, hovered, inView]);

  const current = hovered ?? active;

  // خط از مرکز دایره‌ی ۱ تا مرکز دایره‌ی current پر می‌شه
  const progress = (current / (steps.length - 1)) * 100;

  return (
    <section className="bg-white py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-16 max-w-2xl md:mb-24"
        >
          <p className="mb-4 text-sm font-semibold text-cobalt">
            از ایده تا تحویل
          </p>
          <h2 className="font-display text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">
            چطور کار می‌کند؟
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            چهار قدم ساده؛ بدون پیچیدگی و بدون نیاز به دانش طراحی.
          </p>
        </motion.div>

        <motion.div
          className="relative"
          onViewportEnter={() => setInView(true)}
          onViewportLeave={() => setInView(false)}
          viewport={{ amount: 0.35 }}
        >
          <div className="grid gap-12 md:grid-cols-4 md:gap-6">
            {steps.map((s, i) => {
              const isActive = current === i;
              const isDone = current > i;
              const Preview = s.Preview;
              const isLast = i === steps.length - 1;

              return (
                <motion.div
                  key={s.title}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ delay: i * 0.12, duration: 0.5 }}
                  onMouseEnter={() => setHovered(i)}
                  onMouseLeave={() => {
                    setActive(i);
                    setHovered(null);
                  }}
                  className="relative"
                >
                  {/* ردیف دایره + تکه‌خط: ثابت، بیرون از کارت متحرک */}
                  <div className="relative mb-4 flex h-[68px] items-center justify-center">
                    {/* تکه‌خط از مرکز این دایره تا مرکز دایره‌ی بعدی (سمت چپ در RTL) */}
                    {!isLast && (
                      <div
                        dir="ltr"
                        className="absolute top-1/2 hidden h-[3px] -translate-y-1/2 md:block"
                        style={{
                          // از مرکز این دایره تا مرکز دایره‌ی بعدی (سمت چپ)
                          right: "50%",
                          width: "calc(100% + 1.5rem)",
                          transform: "translateY(-50%) scaleX(-1)",
                        }}
                      >
                        <div className="absolute inset-0 rounded-full bg-border" />
                        <motion.div
                          className="absolute inset-y-0 left-0 origin-left rounded-full bg-cobalt"
                          style={{ width: "100%" }}
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: current > i ? 1 : 0 }}
                          transition={{ duration: 0.8, ease: "easeInOut" }}
                        />
                      </div>
                    )}

                    <div
                      className={`relative z-10 inline-flex h-[68px] w-[68px] items-center justify-center rounded-full border font-display text-3xl font-extrabold transition-all duration-500 ${
                        isActive
                          ? "-translate-y-1 border-cobalt bg-cobalt text-white shadow-lg shadow-cobalt/30"
                          : isDone
                            ? "border-emerald-500 bg-emerald-500 text-white"
                            : "border-border bg-white text-muted-foreground"
                      }`}
                    >
                      {toFa(i + 1)}
                    </div>
                  </div>

                  {/* کارت محتوا: فقط همین بالا میاد */}
                  <div
                    className={`rounded-[28px] p-4 text-center transition-all duration-500 md:-mx-2 ${
                      isActive
                        ? "-translate-y-3 bg-white shadow-xl ring-1 ring-cobalt/20"
                        : "bg-transparent"
                    }`}
                  >
                    <h3 className="mb-2 font-heading text-lg font-bold">
                      {s.title}
                    </h3>
                    <p className="mb-5 text-sm leading-relaxed text-muted-foreground">
                      {s.desc}
                    </p>
                    <div className="rounded-3xl bg-[#F7F5F2] p-4 text-start">
                      <Preview active={isActive} />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
