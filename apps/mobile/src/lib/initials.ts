// Builds initials from a display name for avatar fallbacks. Defaults to two
// letters (people); pass `maxLetters = 1` for club/organisation logos.
export function initialsFor(name: string, maxLetters: 1 | 2 = 2): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "?";
  }
  if (maxLetters === 1) {
    return parts[0].charAt(0).toUpperCase();
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[1][0]).toUpperCase();
}
