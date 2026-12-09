"use client";

import { FileCheck2, Shield, X } from "lucide-react";

interface LegalModalProps {
  isAr: boolean;
  onClose: () => void;
}

export default function LegalModal({ isAr, onClose }: LegalModalProps) {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0, 0, 0, 0.84)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        zIndex: 9998,
      }}
      dir={isAr ? "rtl" : "ltr"}
    >
      <div
        className="jk-card"
        style={{
          width: "100%",
          maxWidth: "520px",
          maxHeight: "82vh",
          overflowY: "auto",
          border: "1px solid var(--accent)",
        }}
      >
        <div className="jk-match-top">
          <span className="jk-badge">
            <Shield size={13} /> {isAr ? "الخصوصية والشروط" : "Privacy & Terms"}
          </span>
          <button
            type="button"
            onClick={onClose}
            style={{ background: "none", border: "none", color: "var(--text-secondary)", cursor: "pointer" }}
          >
            <X size={18} />
          </button>
        </div>

        <h3 style={{ margin: "6px 0 12px", fontSize: "18px", fontWeight: 900 }}>
          {isAr ? "سياسة الخصوصية وشروط الاستخدام — JOKR KORA" : "Privacy Policy & Terms — JOKR KORA"}
        </h3>

        <div style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: 1.75 }}>
          <p>
            <strong style={{ color: "var(--text-primary)" }}>
              {isAr ? "1. حماية البيانات والخصوصية:" : "1. Data Protection & Privacy:"}
            </strong>{" "}
            {isAr
              ? "تطبيق JOKR KORA مخصص لتنظيم مباريات كرة القدم بين الأصدقاء. يتم تشفير جميع بيانات الحسابات وكلمات المرور، ولا يتم عرض رقم هاتفك لأي مستخدم آخر إلا بموافقتك الصريحة لمنظم المباراة فقط."
              : "JOKR KORA is built for private football match coordination. Account data is encrypted, and your phone number is never exposed unless you explicitly enable organizer visibility."}
          </p>

          <p>
            <strong style={{ color: "var(--text-primary)" }}>
              {isAr ? "2. قواعد الحجز والالتزام:" : "2. Booking & Participation Rules:"}
            </strong>{" "}
            {isAr
              ? "عند تأكيد حجز مكانك في القائمة الأساسية، يُرجى الالتزام بالحضور أو الاعتذار مبكرًا لإتاحة الفرصة للاعبين في قائمة الانتظار."
              : "Once confirmed in the primary squad, please attend on time or withdraw early so waitlisted players can take the spot."}
          </p>

          <p>
            <strong style={{ color: "var(--text-primary)" }}>
              {isAr ? "3. السلوك والمحادثات:" : "3. Chat & Conduct:"}
            </strong>{" "}
            {isAr
              ? "يُمنع استخدام ألفاظ غير لائقة في شات المباريات. يحق لمنظم المباراة أو إدارة التطبيق حذف الرسائل المخالفة أو توجيه إنذار أو إيقاف الحسابات المخالفة."
              : "Abusive language is strictly prohibited in match chats. Organizers and platform administration may remove messages or sanction violating accounts."}
          </p>

          <p>
            <strong style={{ color: "var(--text-primary)" }}>
              {isAr ? "4. حقوق المستخدم وحذف الحساب:" : "4. User Rights & Account Deletion:"}
            </strong>{" "}
            {isAr
              ? "يحق لكل مستخدم تعديل بياناته الشخصية أو طلب حذف حسابه نهائيًا في أي وقت من خلال شاشة حسابي."
              : "Every user can update their personal details or request permanent account deletion at any time from the Profile screen."}
          </p>

          <p style={{ marginBottom: 0, color: "var(--accent-bright)", fontWeight: 700 }}>
            <FileCheck2 size={14} style={{ verticalAlign: "middle" }} />{" "}
            {isAr
              ? "المالك والمؤسس: إبراهيم صبحي (Ibrahim Sobhy) — جميع الحقوق محفوظة 2026."
              : "Founder & Owner: Ibrahim Sobhy — All Rights Reserved 2026."}
          </p>
        </div>
      </div>
    </div>
  );
}
