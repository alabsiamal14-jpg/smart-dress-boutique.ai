/**
 * Optional AI assistance for product entry. Nothing here runs automatically:
 * every function is called only when the merchant clicks "Generate with AI".
 * Text suggestions use an LLM only if an API key is configured; otherwise a
 * deterministic local heuristic is used. Image improvements run locally in
 * the browser (canvas) and never leave the device.
 */

export type AiSuggestion = {
  name?: string;
  nameEn?: string;
  description?: string;
  descriptionEn?: string;
  category?: string;
  occasion?: string;
  color?: string;
  source: "ai" | "local";
  note?: string;
};

const OCCASIONS = ["زفاف", "سهرة", "خطوبة", "يومي", "مناسبات", "محجبات"];
const COLORS: [RegExp, string][] = [
  [/أحمر|red|عنابي|مارون/i, "أحمر"],
  [/أزرق|blue|كحلي|نيلي/i, "أزرق"],
  [/أسود|black/i, "أسود"],
  [/أبيض|white|عاجي|كريمي|بيج|beige|cream/i, "أبيض / عاجي"],
  [/أخضر|green|زمردي|فيروزي/i, "أخضر"],
  [/وردي|pink|rose|بني|brown/i, "وردي / بني"],
  [/ذهبي|gold|فضي|silver/i, "ذهبي / فضي"],
];

/** Deterministic, offline suggestions — always available. */
function localSuggest(input: {
  name?: string;
  description?: string;
  category?: string;
  occasion?: string;
  color?: string;
}): AiSuggestion {
  const text = `${input.name ?? ""} ${input.description ?? ""}`;
  const color =
    COLORS.find(([pattern]) => pattern.test(`${text} ${input.color ?? ""}`))?.[1] ?? "";
  const occasion =
    OCCASIONS.find((value) => text.includes(value)) ??
    (/زفاف|عرس|bride|wedding/i.test(text)
      ? "زفاف"
      : /سهرة|حفل|evening|party/i.test(text)
        ? "سهرة"
        : /خطوبة|engagement/i.test(text)
          ? "خطوبة"
          : /يومي|عمل|daily|casual/i.test(text)
            ? "يومي"
            : "");
  const category = input.category || (occasion ? occasion : "");
  const base = input.name?.trim() || "منتج جديد";
  const nameEnGuess = /[\u0600-\u06FF]/.test(base) ? "" : base;

  return {
    name: base ? `${base} — لمسة مميزة` : "",
    nameEn: nameEnGuess,
    description:
      "منتج بتصميم عملي ولمسة عصرية، مصنوع بخامات مختارة بعناية ليناسب الاستخدام اليومي والمناسبات المختلفة.",
    descriptionEn:
      "A well-designed product with a modern touch, made from carefully selected materials for everyday use and special occasions.",
    category,
    occasion,
    color,
    source: "local",
    note: "اقتراحات محلية تلقائية — راجعها وعدّلها قبل الحفظ.",
  };
}

function configuredProvider(): { name: "openai" | "anthropic"; key: string } | null {
  if (process.env.OPENAI_API_KEY) return { name: "openai", key: process.env.OPENAI_API_KEY };
  if (process.env.ANTHROPIC_API_KEY) return { name: "anthropic", key: process.env.ANTHROPIC_API_KEY };
  return null;
}

export function aiAvailable(): boolean {
  return Boolean(configuredProvider());
}

/** Called only from the explicit "Generate with AI" button. */
export async function suggestProduct(input: {
  name?: string;
  description?: string;
  category?: string;
  occasion?: string;
  color?: string;
}): Promise<AiSuggestion> {
  const fallback = localSuggest(input);
  const provider = configuredProvider();
  if (!provider) return fallback;

  const system =
    "You help an online store write professional product listings. Reply with JSON only, keys: name (Arabic), nameEn (English), description (Arabic, 2 short paragraphs), descriptionEn (English, 2 short paragraphs), category, occasion or use case (short phrase, e.g. يومي، مناسبات، عمل، هدايا), color. Do not invent prices or stock.";
  const user = JSON.stringify(input);

  try {
    let text = "";
    if (provider.name === "openai") {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${provider.key}`,
        },
        body: JSON.stringify({
          model: process.env.AI_MODEL || "gpt-4o-mini",
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
          response_format: { type: "json_object" },
          max_tokens: 700,
        }),
      });
      if (!response.ok) return fallback;
      const data = await response.json();
      text = data?.choices?.[0]?.message?.content ?? "";
    } else {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": provider.key,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: process.env.AI_MODEL || "claude-haiku-4-5",
          max_tokens: 700,
          system,
          messages: [{ role: "user", content: user }],
        }),
      });
      if (!response.ok) return fallback;
      const data = await response.json();
      text = (data?.content ?? []).map((block: { text?: string }) => block.text ?? "").join("");
    }

    const parsed = JSON.parse(text.replace(/^```(?:json)?|```$/g, "").trim()) as Partial<AiSuggestion>;
    return {
      name: parsed.name || fallback.name,
      nameEn: parsed.nameEn || fallback.nameEn,
      description: parsed.description || fallback.description,
      descriptionEn: parsed.descriptionEn || fallback.descriptionEn,
      category: parsed.category || fallback.category,
      occasion: parsed.occasion || fallback.occasion,
      color: parsed.color || fallback.color,
      source: "ai",
    };
  } catch {
    return fallback;
  }
}
