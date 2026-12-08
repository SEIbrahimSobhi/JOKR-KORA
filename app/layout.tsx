import type { Metadata } from "next";
import "./styles.css";

export const metadata: Metadata = {
  title: "JOKR KORA — كل المراكز، كل الماتشات",
  description: "نظّم ماتشاتك، اجمع أصحابك، وتابع قوائم اللاعبين مع JOKR KORA."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ar" dir="rtl"><body>{children}</body></html>;
}