"use client";

import { useState } from "react";
import { useLang } from "@/lib/useLang";
import { toast } from "@/lib/toast";

const SERVICE_ID = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID ?? "service_dy22x2o";
const TEMPLATE_ID = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID;
const PUBLIC_KEY = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;

const TEXT = {
  en: {
    title: "Send us a message",
    name: "Your Name",
    email: "Email",
    phone: "Phone (optional)",
    subject: "Subject",
    message: "Message",
    send: "Send Message",
    sending: "Sending…",
    success: "Thank you! Your message was sent.",
    error: "Something went wrong. Please try again.",
  },
  az: {
    title: "Bizə mesaj göndərin",
    name: "Adınız",
    email: "E-poçt",
    phone: "Telefon (ixtiyari)",
    subject: "Mövzu",
    message: "Mesaj",
    send: "Mesaj göndər",
    sending: "Göndərilir…",
    success: "Təşəkkür edirik! Mesajınız göndərildi.",
    error: "Xəta baş verdi. Yenidən cəhd edin.",
  },
  ru: {
    title: "Напишите нам",
    name: "Ваше имя",
    email: "Эл. почта",
    phone: "Телефон (необязательно)",
    subject: "Тема",
    message: "Сообщение",
    send: "Отправить",
    sending: "Отправка…",
    success: "Спасибо! Ваше сообщение отправлено.",
    error: "Что-то пошло не так. Попробуйте ещё раз.",
  },
};

export default function ContactForm() {
  const { lang } = useLang();
  const t = TEXT[lang];
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    // Honeypot: hidden from people, filled in by simple bots.
    const { website, ...params } = data;
    if (website) return;

    setBusy(true);
    try {
      if (!TEMPLATE_ID || !PUBLIC_KEY) throw new Error("EmailJS is not configured");
      const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: SERVICE_ID,
          template_id: TEMPLATE_ID,
          user_id: PUBLIC_KEY,
          template_params: { ...params, sent_at: new Date().toLocaleString("en-GB") },
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      form.reset();
      toast.success(t.success);
    } catch (err) {
      console.error(err);
      toast.error(t.error);
    } finally {
      setBusy(false);
    }
  };

  const field = (name: string, label: string, type: string, required = true) => (
    <div className="field">
      <label htmlFor={`cf-${name}`}>
        {label}
        {required && " *"}
      </label>
      <input
        id={`cf-${name}`}
        name={name}
        type={type}
        required={required}
        maxLength={120}
        disabled={busy}
      />
    </div>
  );

  return (
    <form
      className="contact-form"
      onSubmit={(e) => {
        void submit(e);
      }}
    >
      <h3 className="contact-form__title">{t.title}</h3>
      <div className="contact-form__row">
        {field("from_name", t.name, "text")}
        {field("reply_to", t.email, "email")}
        {field("phone", t.phone, "tel", false)}
        {field("subject", t.subject, "text")}
      </div>
      <div className="field">
        <label htmlFor="cf-message">{t.message} *</label>
        <textarea id="cf-message" name="message" rows={5} required maxLength={2000} />
      </div>
      <div className="hp" aria-hidden="true">
        <label htmlFor="cf-website">Website</label>
        <input id="cf-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={busy}>
        {busy ? t.sending : t.send}
      </button>
    </form>
  );
}
