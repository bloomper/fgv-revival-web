// Small helpers for showing participants and their contact details, shared by the steering group's list and the
// participant's own page.

/**
 * A WhatsApp chat link for a phone number: digits only, a leading 00 or + dropped, and a Swedish leading 0 replaced by
 * the country code 46 ("070-123 45 67" → "https://wa.me/46701234567"). Null when it is too short to be a number.
 */
export function whatsAppUrl(phone: string | null | undefined): string | null {
  const raw = (phone ?? "").trim();
  let digits = raw.replace(/\D/g, "");

  if (raw.startsWith("+")) {
    // Already international
  } else if (digits.startsWith("00")) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0")) {
    digits = `46${digits.slice(1)}`;
  }
  return digits.length >= 8 ? `https://wa.me/${digits}` : null;
}

type NamedPerson = { firstName: string; lastName: string; nickName?: string | null };

const same = (a: string, b: string) => a.trim().toLocaleLowerCase("sv") === b.trim().toLocaleLowerCase("sv");

/**
 * The nicknames to show between the first and the last name, as Spexipedia shows them: the field may hold several,
 * comma separated, and one that only repeats a name is left out.
 */
export function participantNicknames(person: NamedPerson): string[] {
  const names = [person.firstName, person.lastName, ...`${person.firstName} ${person.lastName}`.split(/\s+/)].filter(
    Boolean
  );
  const nicknames: string[] = [];

  for (const nickname of (person.nickName ?? "").split(",").map((n) => n.trim())) {
    if (nickname && !names.some((name) => same(name, nickname)) && !nicknames.some((n) => same(n, nickname))) {
      nicknames.push(nickname);
    }
  }
  return nicknames;
}

/**
 * First name, the nicknames in quotes and the last name, as Spexipedia shows them: Anna ”Spexis” Andersson.
 */
export function participantName(person: NamedPerson): string {
  return [person.firstName, ...participantNicknames(person).map((nickname) => `”${nickname}”`), person.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
}

/**
 * A Swish number as the server keeps it: spaces and dashes removed.
 */
export function normalizeSwishNumber(value: string): string {
  return value.replace(/[\s-]/g, "");
}

/** 10 digits: a private number (07…) or a 123-number. */
export const SWISH_NUMBER = /^\d{10}$/;
export const WHATSAPP_LINK_PREFIX = "https://chat.whatsapp.com/";
