"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";

// ───────────── داده‌ی دسته‌ها: عکس، لینک و اعداد رو اینجا عوض کن ─────────────
const categories = [
  {
    key: "paper-cup",
    title: "لیوان کاغذی",
    sub: "تک‌جداره و دوجداره، با چاپ اختصاصی",
    img: "/categories/paper-cup.jpg", // TODO
    href: "/products/paper-cups", // TODO
    chips: ["حداقل سفارش ۵۰۰ عدد", "از ۱,۲۰۰ تومان"], // TODO
    size: "big",
    pos: "md:col-span-2 md:row-span-2 md:col-start-1 md:row-start-1",
  },
  {
    key: "cloth-bag",
    title: "بگ پارچه‌ای",
    sub: "پارچه‌ی باکیفیت، چاپ دقیق روی بدنه",
    img: "/categories/cloth-bag.jpg", // TODO
    href: "/products/bags", // TODO
    chips: ["حداقل سفارش ۱۰۰ عدد", "از ۱۸,۰۰۰ تومان"], // TODO
    size: "big",
    pos: "md:col-span-2 md:row-span-2 md:col-start-3 md:row-start-1",
  },
  {
    key: "plastic-cup",
    title: "لیوان پلاستیکی",
    img: "/categories/plastic-cup.jpg", // TODO
    href: "/products/plastic-cups", // TODO
    size: "small",
    pos: "md:col-start-1 md:row-start-3",
  },
  {
    key: "lid",
    title: "دربوش",
    img: "/categories/lid.jpg", // TODO
    href: "/products/lids", // TODO
    size: "small",
    pos: "md:col-start-2 md:row-start-3",
  },
  {
    key: "holder",
    title: "نگه‌دارنده لیوان",
    img: "/categories/holder.jpg", // TODO
    href: "/products/holders", // TODO
    size: "small",
    pos: "md:col-span-2 md:col-start-3 md:row-start-3",
  },
] as const;

export default function Categories() {
  return (
    <section className="py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mb-12 max-w-2xl md:mb-16"
        >
          <p className="mb-4 text-sm font-semibold text-cobalt">محصولات</p>
          <h2 className="font-display text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">
            چی لازم داری؟
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            از لیوان و بگ تا دربوش و نگه‌دارنده؛ همه‌چیز برای بسته‌بندی برندت.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-4 md:auto-rows-[260px]">
          {categories.map((c, i) => {
            const big = c.size === "big";
            return (
              <motion.div
                key={c.key}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.5, delay: i * 0.08 }}
                className={`${c.pos} ${big ? "min-h-[360px]" : "min-h-[220px]"}`}
              >
                <Link
                  href={c.href}
                  className="group relative block h-full w-full overflow-hidden rounded-[32px] bg-secondary"
                >
                  {/* عکس با زوم آروم روی hover */}
                  <img
                    src={c.img}
                    alt={c.title}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />

                  {/* گرادیان تیره از پایین برای خوانایی متن */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

                  {/* محتوا */}
                  <div
                    className={`absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 ${
                      big ? "p-7 md:p-8" : "p-5 md:p-6"
                    }`}
                  >
                    <div>
                      {big && "chips" in c && (
                        <div className="mb-3 flex flex-wrap gap-2">
                          {c.chips.map((t) => (
                            <span
                              key={t}
                              className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      )}
                      <h3
                        className={`font-heading font-bold text-white ${
                          big ? "text-2xl md:text-3xl" : "text-lg md:text-xl"
                        }`}
                      >
                        {c.title}
                      </h3>
                      {big && "sub" in c && (
                        <p className="mt-1.5 text-sm text-white/75">{c.sub}</p>
                      )}
                    </div>

                    {/* فلش */}
                    <span
                      className={`flex shrink-0 items-center justify-center rounded-full bg-white text-foreground transition-all duration-300 group-hover:bg-cobalt group-hover:text-white ${
                        big ? "h-12 w-12" : "h-10 w-10"
                      }`}
                    >
                      <ArrowLeft className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
