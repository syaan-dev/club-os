# Shared Component Refactor Analysis

> Status: **Proposal only — no code changes made.**
> Scope: `apps/mobile` (Expo + React Native, Expo Router).
> Goal: standardise the design across screens by extracting repeated JSX/style
> patterns into a small set of reusable primitives, so a change to a pattern is
> made once instead of in 5–16 places.

The app already does a good job of centralising *styles* (`src/styles/*`) and a
few *shells* (`OnboardingShell`, `TabScreenShell`, `AppButton`). The gap is at
the **markup layer**: the same `Modal`/`Pressable`/`Text` trees are hand-rolled
in every screen and modal. That duplication is where design drift creeps in
(one sheet gets a new padding, the others don't; one avatar renders initials
differently; one form label uses a different style token).

Findings are ordered by impact (number of call sites × risk of drift).

---

## 1. Bottom-sheet scaffold — **highest impact (16 call sites)**

> ✅ **Done.** Extracted to [`src/components/BottomSheet.tsx`](../src/components/BottomSheet.tsx)
> and migrated across all 16 call sites. All tests pass.

Every modal in the app repeats the exact same four-layer scaffold:

```tsx
<Modal visible={...} transparent animationType="slide" onRequestClose={onClose}>
  <Pressable style={styles.sheetBackdrop} onPress={onClose}>
    <Pressable style={styles.sheet} onPress={() => {}}>
      <View style={styles.sheetHandle} />
      <Text style={styles.sheetTitle}>{title}</Text>
      {/* body */}
    </Pressable>
  </Pressable>
</Modal>
```

### Where it appears (`styles.sheetBackdrop`)
- `app/(tabs)/members.tsx` (role sheet)
- `app/(tabs)/setup.tsx` (club profile sheet, profile sheet — ×2)
- `src/components/DateField.tsx`
- `src/components/InviteSheet.tsx`
- `src/components/ClubSwitchSheet.tsx`
- `src/components/economy/DuesTab.tsx`
- `src/components/economy/CycleFormModal.tsx`
- `src/components/economy/PlanFormModal.tsx`
- `src/components/economy/LedgerFormModal.tsx`
- `src/components/activity/MeetingFormModal.tsx`
- `src/components/activity/MeetingDetailModal.tsx`
- `src/components/activity/PollFormModal.tsx`
- `src/components/activity/PollDetailModal.tsx`
- `src/components/activity/AnnouncementFormModal.tsx`
- `src/components/activity/NoticeDetailModal.tsx`

### Why refactor
- **16 copies** of the backdrop/handle/dismiss logic. The "tap backdrop to
  close, tap sheet to swallow the press" trick (`onPress={() => {}}`) is a
  subtle detail duplicated everywhere — easy to get wrong in a new modal.
- The form modals additionally repeat the same `ScrollView` config
  (`contentContainerStyle={{ gap: 12 }}`, `showsVerticalScrollIndicator={false}`,
  `keyboardShouldPersistTaps="handled"`).
- Any future change (drag-to-dismiss, backdrop opacity, safe-area padding,
  keyboard handling) currently means editing 16 files.

### Proposed primitive
`src/components/BottomSheet.tsx`

```tsx
<BottomSheet visible={open} title="New meeting" onClose={onClose} scroll>
  {/* body only */}
</BottomSheet>
```

Props: `visible`, `title?`, `onClose`, `scroll?` (wrap body in the standard
`ScrollView`), optional `subtitle?`. This alone removes ~10 lines of boilerplate
per modal and guarantees identical dismiss behaviour.

---

## 2. Labeled form field — **high impact (~25 call sites)** — ✅ Done

The `label + TextInput` pair is repeated across every form modal, plus the
onboarding screens, with **three different label style tokens** for what is
visually the same thing:

- `styles.fieldLabel` — activity/economy modals (`fieldLabel` used ~20×)
- `styles.sheetLabel` — `setup.tsx` sheets
- `styles.inputLabel` — `club.tsx`
- **no label at all**, relying on placeholder — `profile-setup.tsx`,
  `member-profile.tsx`

The `TextInput` itself also repeats `placeholderTextColor` wiring
(`colors.textMuted` in some files, `styles.setupRowMeta.color` in others) and
the `[styles.input, { minHeight: 64/72 }]` multiline override.

### Why refactor
- The **inconsistent label tokens are exactly the "standardisation" problem**
  the request is about — three names for one concept.
- `placeholderTextColor` is sourced inconsistently, so the muted colour can
  drift.
- Multiline sizing is an ad-hoc inline style repeated by hand.

### Proposed primitive
`src/components/FormField.tsx`

```tsx
<FormField label="Title" value={title} onChangeText={setTitle}
           placeholder="Monthly general meeting" />
<FormField label="Agenda (optional)" multiline value={desc} onChangeText={setDesc} />
```

Wraps the label + `TextInput`, centralises `placeholderTextColor`, and exposes a
`multiline` prop that applies the standard min-height. Consolidate `fieldLabel`
/ `sheetLabel` / `inputLabel` into **one** label style behind this component.

> **Outcome:** `FormField` returns a fragment (label + input) so it drops into
> the existing gap-spaced parents with zero layout change. `styles.inputLabel`
> and `styles.sheetLabel` were deleted; `styles.fieldLabel` is now the single
> canonical label token. A `styles.inputMultiline` (`minHeight: 64`) token
> replaces the ad-hoc inline overrides, and per-field `style` still overrides it.
> Migrated: all 6 activity/economy form modals, plus `club.tsx`, `index.tsx`,
> `profile-setup.tsx`, `member-profile.tsx`, and both `setup.tsx` sheets.

---

## 3. Avatar picker (image uploader) — **high impact (5 identical copies)**

The circular "add/change photo/logo" uploader is copy-pasted **verbatim** (only
the handler and hint text differ):

- `app/club.tsx` (club logo)
- `app/member-profile.tsx` (profile photo)
- `app/profile-setup.tsx` (profile photo)
- `app/(tabs)/setup.tsx` (club logo **and** profile photo — ×2)

```tsx
<Pressable style={styles.avatarPicker} onPress={pick} disabled={uploading} ...>
  <View style={styles.avatarPickerCircle}>
    {url ? <Image source={{ uri: url }} style={styles.avatarPickerImage} />
         : <Text style={styles.avatarPickerGlyph}>＋</Text>}
  </View>
  <Text style={styles.avatarPickerHint}>
    {uploading ? "Uploading…" : url ? "Change photo" : "Add photo"}
  </Text>
</Pressable>
```

### Proposed primitive
`src/components/AvatarPicker.tsx`

```tsx
<AvatarPicker imageUrl={onboardAvatarUrl} uploading={uploadingAvatar}
              onPress={pickAndUploadAvatar} noun="photo" /* or "logo" */ />
```

Derives the hint text from `uploading`/`imageUrl`/`noun`. Removes ~20 lines from
each of the 5 sites.

> **Outcome:** `AvatarPicker` takes `imageUrl`, `uploading`, `onPress`, `noun`
> (`"logo"`/`"photo"`), and `accessibilityLabel`, deriving the hint
> (`Uploading…` / `Change <noun>` / `Add <noun>`). Migrated all 5 sites —
> `club.tsx`, `profile-setup.tsx`, `member-profile.tsx`, and both `setup.tsx`
> sheets — with identical behaviour. ✅ Done.

---

## 4. Avatar / initials display — **high impact, currently inconsistent**

Avatars are rendered in at least **five** different ways with **three**
different style families and **two** different initials algorithms:

| Location | Style used | Initials logic |
|---|---|---|
| `members.tsx` | `memberAvatar` | `initialsFor()` (two letters) |
| `InviteSheet.tsx` | (own) | `initialsFor()` (duplicated copy) |
| `ClubSwitchSheet.tsx` | `avatar` | `name.charAt(0)` (one letter) |
| `ClubHeader.tsx` | (own) | `name.charAt(0)` (one letter) |
| `home.tsx` | `clubRowLogo` | `name.charAt(0)` (one letter) |

`initialsFor` is **literally duplicated** in `members.tsx` and `InviteSheet.tsx`.

### Why refactor
- One person's avatar shows `SK`, the club logo fallback shows `S` — visually
  inconsistent for the "same" concept.
- The initials helper lives in two files; a fix to one won't reach the other.

### Proposed primitives
- `src/lib/initials.ts` — single `initialsFor(name)` helper (move the existing
  two-letter version, reuse everywhere).
- `src/components/Avatar.tsx` — `<Avatar name={...} imageUrl={...} size={...} />`
  that renders image-or-initials with a consistent circle. Variants (member vs
  club logo) can be a `variant` prop while sharing the fallback logic.

> **Outcome:** `initialsFor(name, maxLetters)` now lives in `src/lib/initials.ts`
> (default 2 letters for people, `1` for clubs) and the dead duplicate in
> `InviteSheet.tsx` was removed. `Avatar` renders the image-or-initials circle
> with a `variant` (`member` / `club` / `clubRow`) that maps to the existing
> per-surface style families and letter count — so **visuals are unchanged**:
> people keep two-letter initials, club logos keep one-letter. Migrated
> `members.tsx`, `ClubHeader.tsx`, `ClubSwitchSheet.tsx`, and `home.tsx`. The
> per-context styles were the most common for each surface, so no letter-count
> was forced across concepts. ✅ Done.

---

## 5. Segmented control (pill tabs) — **medium impact (5 call sites)**

The `segmentRow` + mapped `segment`/`segmentActive` control is repeated for both
top-level tab switches and in-form toggles:

- `app/(tabs)/activity.tsx` (Meetings / Polls / Notices, with unread badge)
- `app/(tabs)/economy.tsx` (Dues / Ledger / Plans)
- `src/components/economy/LedgerFormModal.tsx` (Income / Expense)
- `src/components/economy/PlanFormModal.tsx` (×2 — frequency, auto-billing)

### Proposed primitive
`src/components/SegmentedControl.tsx`

```tsx
<SegmentedControl
  options={ACTIVITY_TABS}          // { value, label, badge? }
  value={tab}
  onChange={setTab}
/>
```

Supports the optional badge (currently only activity.tsx has it). Standardises
the active/inactive text styling that is currently spread across 5 sites.

> **Outcome:** `SegmentedControl<T>` takes `options` (`{ value, label, badge? }`),
> `value`, `onChange`, and an optional `accessibilityLabelFor` to preserve the
> per-site a11y wording (`… tab`, `Frequency …`, `Auto billing …`,
> `Transaction type …`). Value compared with `===`, so string / boolean values
> both work. Migrated all 5 sites — activity + economy tab switches,
> `LedgerFormModal` income/expense, and `PlanFormModal` frequency + auto-billing.
> The activity badge is passed via the `badge` field on the notices option. ✅ Done.

---

## 6. List row (label + meta + chevron) — **medium impact (4 variants)** — ⏭️ Skipped

> **Decision:** Not extracted. After building the other seven primitives, the
> four rows were re-examined and found to share only the outer
> `Pressable > [leading?] > column(title, meta?) > [trailing?]` skeleton — every
> concrete style differs: four distinct containers (`setupRow` border-bottom,
> `directoryRow` gap row, `clubRow` / `switchRow` bordered cards), four distinct
> title tokens (`setupRowLabel`, `directoryName`, `memberName`,
> `headerClubName`), four meta tokens, and four unrelated trailing elements
> (chevron / role-chip+chevron / chevron / check). A shared `ListRow` would have
> to accept `containerStyle`, `titleStyle`, `metaStyle`, `leading`, `trailing`,
> `onPress`, `disabled` — i.e. pass essentially everything through — yielding a
> leaky, slot-heavy wrapper with near-zero deduplication. Per the original note
> below, extraction is only worthwhile once the row styling is *unified*; that is
> a visual-design decision the team deferred, so it is intentionally left as-is.

The same "row with a title, a sub-line, and a trailing chevron" exists as four
separate implementations:

- `setup.tsx` → local `SetupRow` component (`setupRow`, chevron)
- `members.tsx` → `directoryRow` inline
- `home.tsx` → `clubRow` inline
- `ClubSwitchSheet.tsx` → `switchRow` inline

They differ in leading element (avatar vs none) and trailing element (chevron vs
check vs role chip), but the label/meta column and press behaviour are the same.

### Proposed primitive
`src/components/ListRow.tsx` with `leading?`, `title`, `meta?`, `trailing?`,
`onPress?`. The existing `SetupRow` in `setup.tsx` is effectively the reference
implementation — promote it to a shared component and let the others pass a
`leading={<Avatar .../>}` slot.

> Note: this one has the most visual variation, so it's lower priority than
> 1–4. Extract only if the row styling is meant to be unified.

---

## 7. Destructive / inline action buttons — **medium impact** — ✅ Done

> **Outcome:** `AppButton` now takes a `variant` prop
> (`"primary" | "secondary" | "danger"`) plus optional `accessibilityLabel`.
> All hand-built inline/danger `Pressable`+`Text` buttons were migrated:
> `MeetingFormModal` (Mark completed / Cancel meeting), `CycleFormModal`
> (Generate dues / Resend links), `PlanFormModal` (Archive / Reactivate),
> `PollsTab` (Close poll), `DuesTab` (Pay now / Mark paid), and `PollFormModal`
> (＋ Add option). The `inlineButton`/`dangerButton` style tokens are retained
> and now owned exclusively by `AppButton`.

The "secondary action" and "destructive action" buttons at the bottom of edit
sheets are hand-built with `inlineButton`/`dangerButton` styles in:

- `MeetingFormModal.tsx` (Mark completed / Cancel meeting)
- `CycleFormModal.tsx` (Generate dues / Resend links)
- `PlanFormModal.tsx` (archive/activate)

`AppButton` only covers the primary variant. These secondary/danger variants are
re-implemented as raw `Pressable`+`Text` each time.

### Proposed refactor
Extend `AppButton` with a `variant` prop (`"primary" | "secondary" | "danger"`)
instead of maintaining parallel inline button markup. Keeps all button styling
in one component.

---

## 8. Dropdown select — **low impact (1 call site today, but reusable)** — ✅ Done

> **Outcome:** `src/components/SelectField.tsx` shipped — a generic
> `{ value, options, onChange, placeholder?, accessibilityLabel? }` picker that
> owns its own open/close state and reuses the `dateField` trigger +
> `dropdownMenu` / `dropdownOption` styles. `CycleFormModal` now renders it for
> the plan picker, dropping its bespoke dropdown markup and the local `planOpen`
> state. Ready to reuse for the next "select one from a list" need.

`CycleFormModal.tsx` implements a bespoke dropdown (`dateField` trigger +
`dropdownMenu` + `dropdownOption` list with checkmarks). It's currently used
once, but it duplicates the `DateField` trigger styling and is the natural
"select one from a list" primitive the app will need again (e.g. category
pickers).

### Proposed primitive
`src/components/SelectField.tsx` — a generic `{ label, value, options, onChange }`
picker reusing the existing `dropdownMenu` styles. Extract when a second select
appears.

---

## 9. Near-duplicate onboarding forms — **structural duplication** — ✅ Done

> **Outcome:** Both extractions shipped. `ConsentCheckbox` (`checked` +
> `onToggle`) owns the age + Terms/Privacy row; `ProfileForm`
> (`heading`, optional `subtext`, `submitLabel`, `onSubmit`) owns the whole
> `OnboardingShell` + avatar + four fields + consent + disabled-button body,
> pulling all field state from the shared `useProfile` hook. `profile-setup.tsx`
> and `member-profile.tsx` are now ~15-line wrappers, so the two onboarding
> paths cannot drift apart.

`app/profile-setup.tsx` and `app/member-profile.tsx` are **~90% identical**:
same avatar picker, same four input fields, same consent checkbox row, same
disabled-button logic. The only differences are the heading/subtext and the
final submit handler (`completeBasicProfile` vs `completeMemberOnboarding`).

The **consent checkbox row** (`consentRow` + `consentBox` + `consentTick` +
`consentText` with Terms/Privacy links) is byte-for-byte duplicated in both.

### Proposed refactor
- `src/components/ConsentCheckbox.tsx` — the age + Terms/Privacy consent row
  (shared by both onboarding screens).
- Optionally `src/components/ProfileForm.tsx` — the shared avatar + 4-field body,
  parameterised by heading/subtext/onSubmit. This collapses two screens into one
  reusable form and guarantees the two onboarding paths never drift apart.

---

## Suggested sequencing

Prioritise by leverage and safety (each is mechanical and low-risk):

1. **`BottomSheet`** — 16 sites, biggest boilerplate reduction, purely
   presentational.
2. **`FormField`** + unify the three label tokens — removes the clearest
   standardisation inconsistency.
3. **`AvatarPicker`** — 5 verbatim copies, trivial extraction.
4. **`Avatar` + shared `initialsFor`** — fixes the one-letter vs two-letter
   inconsistency and the duplicated helper.
5. **`SegmentedControl`** — 5 sites.
6. **`AppButton` variants** — folds the inline/danger buttons back in.
7. **`ConsentCheckbox`** (+ optional `ProfileForm`) — de-dupes the two
   onboarding screens.
8. **`ListRow`**, **`SelectField`** — extract when unification is desired /
   when a second select appears.

### Expected outcome
- One place to change each shared pattern → design changes propagate everywhere
  automatically (true standardisation).
- Fewer lines per screen; new screens compose primitives instead of re-deriving
  the sheet/field/avatar markup.
- Consolidation of the drifting style tokens (`fieldLabel`/`sheetLabel`/
  `inputLabel`, member-avatar vs club-logo initials).

### Guardrails
- Keep the current light theme and existing style tokens; primitives should read
  from `src/styles/*`, not introduce new hard-coded values.
- Extract behaviour-preserving wrappers first (no visual change), then unify the
  duplicated tokens as a follow-up.
- After each extraction, run the existing tests in `apps/mobile/__tests__`
  (`formModals.test.tsx`, `App.test.tsx`, etc.) to confirm no regression.
```
