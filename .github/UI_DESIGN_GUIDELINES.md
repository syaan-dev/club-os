# Club OS — Mobile UI Design Guidelines

This document captures the UI conventions used across the Club OS mobile app
(`apps/mobile`). Follow these when adding new screens or components so the app
stays visually consistent. When in doubt, copy an existing screen that is the
closest match rather than inventing new structure.

---

## 1. Current application shape

### App stack
- **Expo + React Native + Expo Router.** Route files live in
  [`../apps/mobile/app`](../apps/mobile/app).
- **Global providers** are set in
  [`../apps/mobile/app/_layout.tsx`](../apps/mobile/app/_layout.tsx):
  `SafeAreaProvider`, `ClubOsProvider`, and the root-level `Toast`.
- **Single shared style entry point:** use
  [`../apps/mobile/src/styles.ts`](../apps/mobile/src/styles.ts), which merges
  the area style modules under `src/styles/`.

### Route structure
- **Onboarding / pre-club flow:** `index.tsx`, `home.tsx`, `club.tsx`,
  `profile-setup.tsx`, `member-requests.tsx`, `member-profile.tsx`
- **In-club flow:** `app/(tabs)/members.tsx`, `activity.tsx`, `economy.tsx`,
  `setup.tsx`
- **Tabs use text/emoji glyphs**, not an icon library. Reference:
  [`../apps/mobile/app/(tabs)/_layout.tsx`](../apps/mobile/app/(tabs)/_layout.tsx)

### Design summary
- The app is a **light, card-based mobile UI** with soft surfaces, subtle
  borders, rounded corners, and simple text-glyph iconography.
- Pre-club screens are **centered onboarding cards** with the Club OS logo and
  focused forms.
- In-club screens are **header + tab/workspace layouts** with segmented
  sub-navigation, list rows, sheets, and action cards.
- Data-heavy features still stay visually simple: the app prefers **cards,
  pills, chips, segmented controls, and bottom sheets** over dense tables or
  complex menus.

---

## 2. Foundations

### Theme
- **Single light theme.** All colors come from the `colors` object in
  [`../apps/mobile/src/styles.ts`](../apps/mobile/src/styles.ts). Never
  hard-code hex values in components — add or reuse a token in `colors`
  instead.
- The few inline hex values that remain (e.g. white button text `#ffffff`) are
  the exception, not the rule. Prefer a token.

### Color tokens (`colors`)
| Token | Value | Use |
| --- | --- | --- |
| `bg` | `#f7f8fa` | Screen background |
| `surface` | `#ffffff` | Cards, sheets, raised surfaces |
| `surfaceAlt` | `#f1f3f6` | Inputs, metric tiles, subtle fills |
| `border` | `#e3e6ea` | Default borders |
| `borderSoft` | `#eef0f3` | Row dividers / separators |
| `textPrimary` | `#1a1d21` | Headings and primary text |
| `textSecondary` | `#5b626c` | Secondary text, labels |
| `textMuted` | `#8a909a` | Meta text, placeholders, timestamps |
| `accent` / `brand` | `#3a6ff7` | Primary actions, links, active states |
| `accentSoft` | `#e6eefe` | Inline/secondary button background |
| `green` | `#16a34a` | Paid / positive / income |
| `red` | `#dc2626` | Errors, overdue, expense, destructive |
| `amber` | `#d97706` | Warnings |

### Typography scale
There is no separate font-size constant file; sizes live in named styles.
Reuse these rather than ad-hoc font sizes:
- **Screen / card heading:** `authHeading` or `cardTitle` — 20–22, weight 700.
- **Section subheading:** `subTitle` — 16, weight 700.
- **Body / row title:** `memberName` — 16, weight 600.
- **Secondary text:** `memberMeta` / `authSubtext` — 14, secondary color.
- **Meta / timestamps:** `metaText` — 12, muted.
- **Field label:** `inputLabel` / `fieldLabel` — 13, weight 600, secondary.

### Spacing & shape
- Card/sheet corner radius: **14–18**. Inputs/buttons: **10**. Pills/badges: **999**.
- Standard content padding: **20** (`container`), card padding **16**, sheet
  padding **18** with `paddingBottom: 40`.
- Vertical rhythm uses `gap` (10–14) on containers, not margins, wherever
  possible.

---

## 3. Screen scaffolds

Every screen is wrapped in one of three shells. **Do not** build a raw
`SafeAreaView` per screen — pick the matching shell.

### `OnboardingShell` — pre-club / auth-style screens
[`../apps/mobile/src/components/OnboardingShell.tsx`](../apps/mobile/src/components/OnboardingShell.tsx)
- Used by: sign-in, home (club list), create club, profile setup, member
  onboarding, membership requests.
- Centered content on `bg`, brand `Logo` on top, `KeyboardAvoidingView`,
  `keyboardShouldPersistTaps="handled"`, and a subtle **Sign out** link when a
  session exists.
- Screens supply their own `authCard` blocks as children.

### `TabScreenShell` — inside-a-club tab screens
[`../apps/mobile/src/components/TabScreenShell.tsx`](../apps/mobile/src/components/TabScreenShell.tsx)
- Used by: Members, Activity, Economy, Setup tabs.
- Renders the `ClubHeader` (club avatar, name, role, switch chevron) then a
  scrollable `container`.
- Pass `showLoading` to show a centered spinner while `loading`.

### Sign-in screen
[`../apps/mobile/app/index.tsx`](../apps/mobile/app/index.tsx) is the reference
implementation for the
`auth*` visual style (logo, `authCard`, `inputLabel` + `input`, primary
`AppButton`, footer link). New auth-adjacent screens should mirror it.

---

## 4. Shared UI components currently used

These are the reusable UI components currently in active use across the mobile
app. Prefer extending or reusing them over creating parallel one-off patterns.

| Component | Path | Purpose | Current usage |
| --- | --- | --- | --- |
| `AppButton` | [`../apps/mobile/src/components/AppButton.tsx`](../apps/mobile/src/components/AppButton.tsx) | Button with `variant` (`primary` CTA, `secondary` soft-accent inline, `danger` destructive) | Auth, onboarding, members, setup, all form modals; inline/danger actions in activity + economy sheets |
| `BottomSheet` | [`../apps/mobile/src/components/BottomSheet.tsx`](../apps/mobile/src/components/BottomSheet.tsx) | Standard bottom-sheet scaffold (dim backdrop, grab handle, optional title, tap-to-dismiss, optional form `ScrollView`) | Every modal/sheet: members role, setup profiles, dues, all activity/economy modals, invite, club switch, date picker |
| `FormField` | [`../apps/mobile/src/components/FormField.tsx`](../apps/mobile/src/components/FormField.tsx) | Standard labeled text input (optional `fieldLabel`, muted placeholder, `multiline` min-height) | All activity/economy form modals, create-club, sign-in, profile setup, member profile, setup sheets |
| `AvatarPicker` | [`../apps/mobile/src/components/AvatarPicker.tsx`](../apps/mobile/src/components/AvatarPicker.tsx) | Circular tap-to-upload avatar/logo control with derived hint text | Create-club, profile setup, member profile, setup club + profile sheets |
| `Avatar` | [`../apps/mobile/src/components/Avatar.tsx`](../apps/mobile/src/components/Avatar.tsx) | Circular image-or-initials avatar; `variant` selects style + letter count | Members directory, club header, club switch sheet, home club list |
| `SegmentedControl` | [`../apps/mobile/src/components/SegmentedControl.tsx`](../apps/mobile/src/components/SegmentedControl.tsx) | Pill-style segment switcher with optional badge | Activity + Economy tab switches, ledger income/expense, plan frequency + auto-billing |
| `SelectField` | [`../apps/mobile/src/components/SelectField.tsx`](../apps/mobile/src/components/SelectField.tsx) | Generic "pick one from a list" dropdown (own open state, checkmark on the active option) | Economy billing-cycle plan picker |
| `ConsentCheckbox` | [`../apps/mobile/src/components/ConsentCheckbox.tsx`](../apps/mobile/src/components/ConsentCheckbox.tsx) | Age + Terms/Privacy consent checkbox row (`checked` / `onToggle`) | Onboarding profile forms |
| `ProfileForm` | [`../apps/mobile/src/components/ProfileForm.tsx`](../apps/mobile/src/components/ProfileForm.tsx) | Shared onboarding body (shell + avatar + 4 fields + consent + submit), parameterised by `heading` / `subtext` / `submitLabel` / `onSubmit` | Profile setup + member onboarding screens |
| `Logo` | [`../apps/mobile/src/components/Logo.tsx`](../apps/mobile/src/components/Logo.tsx) | Brand mark + optional wordmark built from native views | Onboarding/auth shell |
| `OnboardingShell` | [`../apps/mobile/src/components/OnboardingShell.tsx`](../apps/mobile/src/components/OnboardingShell.tsx) | Wrapper for pre-club flows | Sign-in, home, create club, profile setup, onboarding |
| `TabScreenShell` | [`../apps/mobile/src/components/TabScreenShell.tsx`](../apps/mobile/src/components/TabScreenShell.tsx) | Wrapper for in-club tabs | Members, Activity, Economy, Setup |
| `ClubHeader` | [`../apps/mobile/src/components/ClubHeader.tsx`](../apps/mobile/src/components/ClubHeader.tsx) | Active club identity block with role and member count | Top of all in-club tabs |
| `ClubSwitchSheet` | [`../apps/mobile/src/components/ClubSwitchSheet.tsx`](../apps/mobile/src/components/ClubSwitchSheet.tsx) | Bottom sheet for switching clubs / going back to create-or-join flow | Opened from `ClubHeader` |
| `InviteSheet` | [`../apps/mobile/src/components/InviteSheet.tsx`](../apps/mobile/src/components/InviteSheet.tsx) | Multi-mode member invite flow (contacts, denied state, share link) | Members tab |
| `DateField` | [`../apps/mobile/src/components/DateField.tsx`](../apps/mobile/src/components/DateField.tsx) | Tap-to-open native date / datetime field | Activity and Economy forms |
| `Toast` | [`../apps/mobile/src/components/Toast.tsx`](../apps/mobile/src/components/Toast.tsx) | Global transient success/error/info feedback | App root |
| Activity modals | `src/components/activity/*Modal.tsx` | Create/edit/detail sheets for meetings, polls, and notices | Activity tab |
| Economy modals | `src/components/economy/*FormModal.tsx` | Create/edit sheets for plans, cycles, and ledger entries | Economy tab |

### Navigation-specific patterns
- The tab bar uses **text/emoji glyphs** instead of icon dependencies.
- Inside the Activity and Economy tabs, use the shared **`SegmentedControl`**
  for sub-section switches rather than hand-mapping `segmentRow` / `segment` /
  `segmentActive`. Pass `options` (`{ value, label, badge? }`), `value`,
  `onChange`, and optionally `accessibilityLabelFor` to customise the a11y
  wording. The same control covers in-form toggles (income/expense, frequency,
  auto-billing).
- Root navigation is intentionally simple: onboarding stack first, then club
  tabs after a club is opened.

### Bottom sheets
- Build every modal/sheet with **`BottomSheet`** rather than hand-rolling the
  `Modal` + `sheetBackdrop` + `sheet` + `sheetHandle` scaffold. It guarantees
  identical dismiss behaviour (tap backdrop to close, tap sheet to swallow the
  press), grab handle, and safe padding.
- Pass `title` for the standard `sheetTitle`; pass `scroll` for the standard
  create/edit form `ScrollView` (12px gap, keyboard-persisting taps). Detail
  sheets with custom scroll config can supply their own `ScrollView` as
  children. Use `showHandle={false}` only when a sheet renders a custom header.

### Form fields
- Build every labeled text input with **`FormField`** rather than pairing a
  `Text` label with a bare `TextInput`. It renders the single canonical
  `fieldLabel` token, wires the muted `placeholderTextColor`, and drops in as a
  fragment so it fits the existing gap-spaced form layout with no wrapper.
- Pass `label` for a labeled field, omit it for placeholder-only inputs (e.g.
  onboarding profile forms). Pass `multiline` for the standard textarea
  min-height; supply `style={{ minHeight: N }}` to override per field. All other
  `TextInput` props (`keyboardType`, `autoCapitalize`, `maxLength`, etc.) pass
  through.
- There is **one** label token — `fieldLabel`. The old `inputLabel` and
  `sheetLabel` tokens were removed; do not reintroduce parallel label styles.

### Avatar / logo upload
- Use **`AvatarPicker`** for every circular tap-to-upload photo/logo control
  rather than hand-rolling the `avatarPicker` + `avatarPickerCircle` +
  `avatarPickerGlyph` + `avatarPickerHint` scaffold.
- Pass `imageUrl`, `uploading`, `onPress`, a `noun` (`"logo"` or `"photo"`), and
  an `accessibilityLabel`. The hint text (`Uploading…` / `Change <noun>` /
  `Add <noun>`) is derived automatically.

### Avatars (image or initials)
- Use **`Avatar`** to render a person's photo / club logo with an initials
  fallback rather than hand-rolling the `View` + `Image`-or-`Text` circle.
- Pass `name`, optional `imageUrl`, and a `variant`: `member` (two-letter
  initials, directory rows), `club` (one-letter, header + club-switch sheet), or
  `clubRow` (one-letter, home club list). The variant maps to the existing style
  family, so people show two-letter initials and club logos show one letter.
- The shared `initialsFor(name, maxLetters)` helper lives in
  [`../apps/mobile/src/lib/initials.ts`](../apps/mobile/src/lib/initials.ts);
  reuse it rather than re-implementing name-splitting.

### Onboarding profile forms
- Both onboarding screens (`app/profile-setup.tsx`, `app/member-profile.tsx`)
  render the shared **`ProfileForm`** rather than hand-building the shell +
  avatar + four fields + consent + submit. Pass `heading`, optional `subtext`,
  `submitLabel`, and `onSubmit`; all field state comes from the shared
  `useProfile` hook, so the two flows cannot drift apart.
- The age + Terms/Privacy consent row is the shared **`ConsentCheckbox`**
  (`checked` + `onToggle`). Use it anywhere a consent gate is needed; do not
  re-inline the `consentRow` / `consentBox` / `consentTick` markup.

### Select / dropdown fields
- For a "pick one from a list" control, use the shared **`SelectField`**
  (`value`, `options`, `onChange`, optional `placeholder` / `accessibilityLabel`)
  rather than hand-rolling a `dateField` trigger + `dropdownMenu`. It owns its
  own open/close state and renders the checkmark on the active option.

---

## 5. Core building blocks

### Cards
- **`card`** — standard in-club content card (surface, radius 14, border,
  padding 16, `gap` 10).
- **`authCard`** — onboarding card; same idea with a soft shadow/elevation and
  radius 18. Stack multiple with `marginTop: 16`.

### Buttons
- Always use the shared **`AppButton`**
  ([`../apps/mobile/src/components/AppButton.tsx`](../apps/mobile/src/components/AppButton.tsx))
  with the appropriate `variant` rather than hand-rolling a `Pressable` + `Text`
  pair. Pass `accessibilityLabel` for a custom a11y string and `disabled` for the
  loading/disabled opacity.
  - **`primary`** (default) — solid `brand` fill, white text. The main CTA; one
    primary action per card.
  - **`secondary`** — soft `accent` background, accent text (`inlineButton`
    styling) for inline/row-level actions like "Generate dues", "Pay now", or
    "＋ Add option".
  - **`danger`** — red-outline destructive action like "Cancel meeting" or
    "Archive plan".
- **Link action:** `inviteLink` / `inviteLinkText` (accent text, no fill) for
  low-emphasis actions and the "＋ New" pattern.

### Branding
- Use the shared `Logo` component
  ([`../apps/mobile/src/components/Logo.tsx`](../apps/mobile/src/components/Logo.tsx))
  for brand presentation. Do not recreate the mark or wordmark inline.
- The app uses **text glyphs** like `＋`, `›`, `✓`, `⌄`, `▦`, and emoji where
  a light icon treatment is needed.

### "＋ New" + edit-modal pattern
This is the standard way to create/edit list items (used in Economy dues plans
& cycles). Reuse it for any manageable collection:
- A `sectionHeaderRow` with the title/subtitle on the left and a
  `inviteLink`/`inviteLinkText` showing the literal `＋ New` on the right.
- Tapping a list row opens the **same** modal in edit mode (prefilled);
  `＋ New` opens it empty. One modal serves both create and edit.

### Row chevron = "this row is actionable"
A trailing chevron is the single, consistent signal that a list row navigates
or opens an editor. Treat its presence as meaningful, not decorative:
- **Show a trailing `›` (`styles.headerChevron`) only when the row is
  actionable** for the current user — i.e. tapping it does something (opens an
  edit sheet, a detail view, a role picker, etc.).
- **Omit the chevron when the row is read-only or disabled** (e.g. a member who
  lacks the role to edit, or your own row that can't be changed). The row may
  still render, but without the chevron it reads as static.
- Drive the chevron off the **same condition** that gates the `onPress`
  handler, so the affordance never lies. Example from the Members tab:
  ```tsx
  const canEditRow =
    canManageRoles && item.status === "active" && item.id !== currentMemberId;
  // ...
  <Pressable onPress={canEditRow ? () => openRow(item) : undefined}>
    {/* row content */}
    {canEditRow ? <Text style={styles.headerChevron}>›</Text> : null}
  </Pressable>
  ```
- Do **not** use a pencil/edit glyph for this. The chevron is the house style
  for "tap to open"; reserve other glyphs for distinct meanings.

### Bottom-sheet modals
Used for all create/edit/detail forms. Structure:
```tsx
<Modal transparent animationType="slide" visible={open} onRequestClose={close}>
  <Pressable style={styles.sheetBackdrop} onPress={close}>
    <Pressable style={styles.sheet} onPress={() => {}}>
      <View style={styles.sheetHandle} />
      <Text style={styles.sheetTitle}>{editing ? "Edit …" : "New …"}</Text>
      <ScrollView
        contentContainerStyle={{ gap: 12 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* fields + a single primary AppButton */}
      </ScrollView>
    </Pressable>
  </Pressable>
</Modal>
```
- Backdrop press closes; inner press is swallowed (`onPress={() => {}}`).
- `sheet` already includes `paddingBottom: 40` for safe spacing above the edge.
- Title reads `Edit …` vs `New …` based on whether an id is being edited.

### Date/time fields
- Use the shared `DateField`
  ([`../apps/mobile/src/components/DateField.tsx`](../apps/mobile/src/components/DateField.tsx))
  instead of free-text date input.
- Android opens the native picker directly; iOS uses the same sheet visual
  language with Cancel/Done actions.

### Global feedback
- Transient action feedback should go through the root `Toast`
  ([`../apps/mobile/src/components/Toast.tsx`](../apps/mobile/src/components/Toast.tsx))
  rather than ad-hoc inline banners.
- Data / action hooks should surface success or failure through the existing
  context helpers instead of screen-local notification systems.

### Inputs
- Always `styles.input` with `placeholderTextColor={colors.textMuted}`.
- Precede important inputs with an `inputLabel`.
- Set proper keyboard props (`keyboardType`, `autoCapitalize="none"` for email,
  `autoComplete`/`textContentType` for phone & OTP).

### Segmented selectors
For small enum choices (e.g. Income/Expense, frequency, Manual/Auto) use the
`segmentRow` + `segment` / `segmentActive` + `segmentText` / `segmentTextActive`
styles rather than a picker.

### Lists & rows
- Use `FlatList` with `ItemSeparatorComponent` rendering `styles.separator`,
  and `scrollEnabled={false}` when nested inside the shell's `ScrollView`.
- Row title `memberName`, secondary line `memberMeta`, trailing meta
  `metaText`. Tappable rows are `Pressable` with an `accessibilityRole`/
  `accessibilityLabel`.
- Avatar-based rows should reuse the current pattern: image if available,
  otherwise initials in a filled circle.

### Status colors
Map state to the semantic helpers: `paid` (green), `unpaid` (red), `warn`
(amber), `muted` (secondary). Income is `paid`/`+`, expense is `unpaid`/`-`.

---

## 6. Content & copy

- **No step numbers** in headings (no "1. …", "2. …").
- **No filler subtext.** Drop lines that restate the obvious ("New members need
  basic information…"). Keep only copy that helps the user act.
- Headings are short noun phrases: "Your clubs", "Create a club", "Join the
  club", "Membership requests".
- Buttons are concise verb phrases: "Create club", "Save and continue",
  "Accept invitation".
- Use real typographic glyphs already adopted in the codebase: `＋` (fullwidth
  plus), `·` middot (`\u00b7`), `₹` rupee (`\u20b9`), `×` (`\u00d7`),
  `✎` pen/edit (`\u270E`). Avoid icon libraries — the app intentionally has no
  `@expo/vector-icons` dependency.

---

## 7. Accessibility

- Tappable non-button elements get `accessibilityRole="button"` and a
  descriptive `accessibilityLabel` (e.g. `Edit plan ${name}`, `New dues plan`).
  Tests rely on these labels, so keep them stable and meaningful.
- Maintain text contrast by using `textPrimary`/`textSecondary` on light
  surfaces; reserve `textMuted` for non-essential meta.

---

## 8. Conventions & constraints

- **No new dependencies** for UI. Build from React Native primitives + the
  existing style tokens. The brand `Logo` is drawn from native `View`s, not SVG.
- **Centralize styles.** Add shared styles to `src/styles.ts`; only use inline
  styles for one-off layout tweaks (e.g. `marginTop`). Remove styles that become
  unused when you delete a screen.
- **State & data** flow through `useClubOs()`
  ([`../apps/mobile/src/ClubOsContext.tsx`](../apps/mobile/src/ClubOsContext.tsx));
  screens stay presentational. Toast feedback uses the context's
  `setInfoText` / `setErrorText` helpers.
- **Verify before done:** `npm run format`, `npx tsc --noEmit`, and `npx jest`
  must all pass. Update label-based test assertions when you rename headings or
  buttons.

---

## 9. Quick checklist for a new screen

1. Pick the right shell (`OnboardingShell` vs `TabScreenShell`).
2. Check `.github/UI_DESIGN_GUIDELINES.md` and reuse the shared component
   inventory before creating anything new.
3. Wrap content in `card` / `authCard`; one short heading, no step numbers.
4. Inputs via `styles.input` + `inputLabel`; use `DateField` for dates/times.
5. One primary `AppButton`; inline/link styles for secondary actions.
6. Collections use the `＋ New` + shared edit-modal (bottom sheet) pattern.
7. Colors and sizes from tokens/named styles only — no raw hex, no ad-hoc fonts.
8. Add `accessibilityLabel`s to tappable rows.
9. Run format, tsc, and jest.
