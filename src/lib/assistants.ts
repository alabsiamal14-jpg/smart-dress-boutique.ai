/**
 * Five independent admin-only assistants. Deterministic local answers keep the
 * system usable without API keys; an LLM is used only when explicitly called.
 */
import type { DictKey, Locale } from "./i18n";

export type AssistantRole = "products" | "pricing" | "sales" | "fashion" | "engineer";

export const ASSISTANTS: {
  id: AssistantRole;
  titleKey: DictKey;
  system: string;
  hint: string;
}[] = [
  {
    id: "products",
    titleKey: "assistantProducts",
    system:
      "You are a product data assistant for an e-commerce merchant. Suggest clear product titles, bullet points, specs and missing attributes. Never invent stock, supplier codes or internal identifiers.",
    hint: "أعطني قائمة تحقق لنشر منتج جديد",
  },
  {
    id: "pricing",
    titleKey: "assistantPricing",
    system:
      "You are a pricing assistant. Suggest retail, wholesale and bulk price tiers, margins and promo ideas. Always state assumptions and never present estimates as verified costs.",
    hint: "كيف كيف أحدد سعر منتج تكلفته 120 ريال؟",
  },
  {
    id: "sales",
    titleKey: "assistantSales",
    system:
      "You are a sales assistant. Draft short WhatsApp replies, follow-up messages and offer copy. Be polite, factual and avoid false urgency or fabricated discounts.",
    hint: "اكتب رد واتساب لعميلة تسأل عن المقاس",
  },
  {
    id: "fashion",
    titleKey: "assistantFashion",
    system:
      "You are a fashion assistant. Help customers choose by occasion, fit, colour and budget, using only catalogue facts. Admit uncertainty and suggest asking the merchant for measurements.",
    hint: "مناسبة سهرة بميزانية 500 ريال — ما المقترح؟",
  },
  {
    id: "engineer",
    titleKey: "assistantEngineer",
    system:
      "You are a principal software engineer advising the store owner. Review architecture, security, performance and rollout risk. Prefer additive changes and do not propose rebuilding working systems.",
    hint: "ما أولوية تحسين الأمان قبل الإطلاق؟",
  },
];

export function assistantByRole(role: string) {
  return ASSISTANTS.find((assistant) => assistant.id === role) ?? null;
}

function localAnswer(role: AssistantRole, message: string, locale: Locale): string {
  const text = message.trim();
  const arabic = locale === "ar";
  const intro = arabic ? "إجابة مساعدة محلية (بدون مفتاح AI):\n\n" : "Local advisory answer (no AI key):\n\n";

  if (role === "products") {
    return intro + (arabic
      ? `لـ «${text || "المنتج"}»: تأكد من الاسم بالعربية والإنجليزية، وصف موجز، صورة غلاف واضحة، مقاسات وألوان فعلية، مخزون دقيق، وخامة. لا تضف رمز المنتج أو بيانات المورد في الواجهة العامة.`
      : `For “${text || "the product"}”: verify AR/EN names, short description, a clear cover image, real sizes and colors, accurate stock and material. Never expose SKU or supplier data publicly.`);
  }
  if (role === "pricing") {
    return intro + (arabic
      ? "قسّم السعر إلى تجزئة وجملة وكميات، واترك هامشاً للخصم. لا تستخدم تكلفة المورد في الواجهة. جرّب: سعر تجزئة + سعر جملة من 10 قطع + سعر كميات من 50."
      : "Split pricing into retail, wholesale and bulk tiers with room for promos. Never expose supplier cost. Try: retail + wholesale from 10 units + bulk from 50.");
  }
  if (role === "sales") {
    return intro + (arabic
      ? "رد مقترح: «أهلاً! يتوفر هذا المنتج بمقاسات … والسعر … ريال. هل تودين التحقق من المقاس المناسب؟» — عدّل المقاس والسعر من بيانات المنتج الفعلية."
      : "Suggested reply: “Hi! This item is available in sizes … at … SAR. Would you like help choosing a size?” — replace placeholders with real catalogue data.");
  }
  if (role === "fashion") {
    return intro + (arabic
      ? "اسألي عن المناسبة والمقاس والميزانية، ثم اعرضي منتجات مطابقة من الكتالوج فقط. عند الشك في المقاس، اطلب القياسات من التاجر ولا تخمّني."
      : "Ask about occasion, size and budget, then recommend only products present in the catalogue. When unsure about fit, ask the merchant for measurements.");
  }
  return intro + (arabic
    ? "الأولويات: حماية لوحة الإدارة، إزالة كلمات المرور الافتراضية، فصل بيانات المتاجر، ثم مراقبة الأداء. أي تغيير يجب أن يكون إضافياً وقابلاً للتراجع."
    : "Priorities: protect the admin, remove default passwords, isolate tenant data, then monitor performance. Every change should be additive and reversible.");
}

export async function askAssistant(
  role: AssistantRole,
  message: string,
  locale: Locale,
): Promise<{ answer: string; source: "ai" | "local" }> {
  const assistant = assistantByRole(role);
  if (!assistant) return { answer: "Unknown assistant", source: "local" };

  const key = process.env.OPENAI_API_KEY;
  if (!key) return { answer: localAnswer(role, message, locale), source: "local" };

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL || "gpt-4o-mini",
        messages: [
          { role: "system", content: assistant.system },
          { role: "user", content: `${locale === "ar" ? "أجب بالعربية" : "Answer in English"}: ${message}` },
        ],
        max_tokens: 500,
      }),
    });
    if (!response.ok) return { answer: localAnswer(role, message, locale), source: "local" };
    const data = await response.json();
    const answer = data?.choices?.[0]?.message?.content;
    return typeof answer === "string" && answer.trim()
      ? { answer: answer.trim(), source: "ai" }
      : { answer: localAnswer(role, message, locale), source: "local" };
  } catch {
    return { answer: localAnswer(role, message, locale), source: "local" };
  }
}
