export type GreetingTextPart = { text: string; highlighted: boolean }

// "*text*" is a highlight, as in WhatsApp, and a blank line starts another paragraph. An
// asterisk with no pair stays as typed
export const getGreetingParagraphs = (message: string): GreetingTextPart[][] =>
  message
    .trim()
    .split(/\n\s*\n/)
    .filter(Boolean)
    .map((paragraph) =>
      paragraph
        .split(/(\*[^*\n]+\*)/)
        .filter(Boolean)
        .map((text) =>
          /^\*[^*\n]+\*$/.test(text)
            ? { text: text.slice(1, -1), highlighted: true }
            : { text, highlighted: false }
        )
    )
