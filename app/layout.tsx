import type { Metadata } from "next";
import UpdateChecker from "./UpdateChecker";
import "./styles.css";

export const metadata: Metadata = {
  title: "JOKR KORA — كل المراكز، كل الماتشات",
  description: "نظّم ماتشاتك، اجمع أصحابك، وتابع قوائم اللاعبين مع JOKR KORA."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar">
      <body>
        <UpdateChecker />
        {children}
      </body>
    </html>
  );
}
