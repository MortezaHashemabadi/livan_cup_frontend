"use client";

import { useEffect, useRef } from "react";
import { animate, motion, useInView } from "framer-motion";

const stats = [
  { value: 500, symbol: "+", unit: "", label: "کسب‌وکار و برند" },
  { value: 20, symbol: "+", unit: "میلیون", label: "محصول تولیدشده" },
  { value: 50, symbol: "+", unit: "", label: "شهر در سراسر ایران" },
  { value: 95, symbol: "٪", unit: "", label: "رضایت مشتریان" },
];

// اسم یا لوگوی مشتری‌های واقعی رو جایگزین کن
const clients = [
  "کافه الف",
  "رستوران ب",
  "داروخانه پ",
  "نانوایی ت",
  "کافه‌رستوران ج",
  "قنادی چ",
  "برند ح",
  "کافه خ",
];

const toFa = (n: number) =>
  Math.round(n).toLocaleString("fa-IR", { useGrouping: false });

function Counter({ value, symbol }: { value: number; symbol: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });

  useEffect(() => {
    if (!inView || !ref.current) return;
    const node = ref.current;
    const controls = animate(0, value, {
      duration: 1.8,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        node.textContent = toFa(v);
      },
    });
    return () => controls.stop();
  }, [inView, value]);

  // bdi + ltr: ترتیب «عدد ← علامت» رو در RTL ثابت نگه می‌داره
  return (
    <bdi dir="ltr" className="inline-flex items-baseline gap-1">
      <span ref={ref}>{toFa(0)}</span>
      <span className="text-cobalt">{symbol}</span>
    </bdi>
  );
}

export default function SocialProof() {
  return (
    <section className="py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative overflow-hidden rounded-[40px] bg-foreground p-10 text-center md:p-20"
        >
          <div className="pointer-events-none absolute right-1/4 top-0 h-[300px] w-[300px] rounded-full bg-cobalt/20 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 left-1/4 h-[200px] w-[200px] rounded-full bg-soft-peach/10 blur-3xl" />

          <div className="relative">
            <h2 className="mx-auto mb-14 max-w-2xl text-lg leading-8 text-background/60 md:mb-20 md:text-xl">
              مورد اعتماد کافه‌ها، رستوران‌ها و برندهای سراسر ایران
            </h2>

            <div className="grid grid-cols-2 gap-y-12 md:grid-cols-4 md:gap-y-0">
              {stats.map((stat, i) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.12, duration: 0.6 }}
                  className={`flex flex-col items-center px-4 md:px-6 ${
                    i !== 0 ? "md:border-r md:border-background/10" : ""
                  }`}
                >
                  <p className="font-display text-5xl font-extrabold leading-none tracking-tight text-background md:text-6xl">
                    <Counter value={stat.value} symbol={stat.symbol} />
                  </p>

                  {/* واحد (میلیون) جدا و کوچیک‌تر؛ برای بقیه یه فضای هم‌ارتفاع می‌ذاریم تا تراز بمونن */}
                  <p className="mt-2 h-6 text-base font-bold text-background/80 md:text-lg">
                    {stat.unit}
                  </p>

                  <p className="mt-2 text-sm text-background/50 md:text-base">
                    {stat.label}
                  </p>
                </motion.div>
              ))}
            </div>

            {/* ردیف مشتری‌ها */}
            <div className="mt-16 md:mt-24" dir="ltr">
              <p className="mb-8 text-sm text-background/40">
                برخی از مشتریان ما
              </p>
              <div
                className="relative overflow-hidden"
                style={{
                  maskImage:
                    "linear-gradient(to right, transparent, black 15%, black 85%, transparent)",
                  WebkitMaskImage:
                    "linear-gradient(to right, transparent, black 15%, black 85%, transparent)",
                }}
              >
                <motion.div
                  dir="ltr"
                  className="flex w-max gap-14"
                  animate={{ x: ["0%", "-50%"] }}
                  transition={{
                    duration: 30,
                    ease: "linear",
                    repeat: Infinity,
                  }}
                >
                  {[...clients, ...clients].map((name, i) => (
                    <span
                      key={i}
                      dir="rtl"
                      className="whitespace-nowrap text-xl font-bold text-background/30 transition-colors hover:text-background/70 md:text-2xl cursor-auto"
                    >
                      {name}
                    </span>
                  ))}
                </motion.div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
